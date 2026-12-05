import crypto from 'crypto';
import { RowDataPacket } from 'mysql2';
import { pool } from '../config/db';
import { AppError } from '../middleware/error.middleware';

export async function startQuizAttempt(userId: string, quizId: string) {
  const [questions] = await pool.query<RowDataPacket[]>(
    'SELECT id FROM questions WHERE quiz_id = ?',
    [quizId]
  );
  if (questions.length === 0) {
    throw new AppError('Cannot start quiz: no questions found', 400);
  }

  const attemptId = `att_${crypto.randomUUID().slice(0, 12)}`;
  await pool.query(
    `INSERT INTO quiz_attempts (id, user_id, quiz_id, status, total_questions)
     VALUES (?, ?, ?, 'in_progress', ?)`,
    [attemptId, userId, quizId, questions.length]
  );

  const [rows] = await pool.query<RowDataPacket[]>(
    'SELECT * FROM quiz_attempts WHERE id = ? LIMIT 1',
    [attemptId]
  );
  return rows[0];
}

// Module 6: Smart Question Fetching — returns unanswered questions for this attempt
export async function getUnansweredQuestions(attemptId: string, userId: string) {
  const [attempts] = await pool.query<RowDataPacket[]>(
    'SELECT id, user_id, quiz_id, status FROM quiz_attempts WHERE id = ? LIMIT 1',
    [attemptId]
  );
  const attempt = attempts[0];
  if (!attempt) throw new AppError('Attempt not found', 404);
  if (attempt.user_id !== userId) throw new AppError('Forbidden', 403);

  const [unanswered] = await pool.query<RowDataPacket[]>(
    `SELECT q.id, q.quiz_id, q.type, q.question_text, q.option_a, q.option_b, q.option_c, q.option_d
     FROM questions q
     WHERE q.quiz_id = ?
       AND q.id NOT IN (
         SELECT ua.question_id FROM user_answers ua WHERE ua.attempt_id = ?
       )
     ORDER BY q.id ASC`,
    [attempt.quiz_id, attemptId]
  );

  return {
    attempt_id: attemptId,
    remaining_count: unanswered.length,
    questions: unanswered
  };
}

// Module 5: Auto-save answer (upsert on attempt_id + question_id)
export async function saveAttemptAnswer(
  attemptId: string,
  userId: string,
  input: { question_id: string; selected_option: 'A' | 'B' | 'C' | 'D' }
) {
  const [attempts] = await pool.query<RowDataPacket[]>(
    'SELECT id, user_id, quiz_id, status FROM quiz_attempts WHERE id = ? LIMIT 1',
    [attemptId]
  );
  const attempt = attempts[0];
  if (!attempt) throw new AppError('Attempt not found', 404);
  if (attempt.user_id !== userId) throw new AppError('Forbidden', 403);
  if (attempt.status === 'completed') throw new AppError('Attempt already submitted', 400);

  const [questions] = await pool.query<RowDataPacket[]>(
    'SELECT id, correct_answer FROM questions WHERE id = ? AND quiz_id = ? LIMIT 1',
    [input.question_id, attempt.quiz_id]
  );
  if (!questions[0]) throw new AppError('Question does not belong to this quiz', 400);

  const isCorrect = questions[0].correct_answer === input.selected_option ? 1 : 0;
  const answerId = `ans_${crypto.randomUUID().slice(0, 12)}`;

  await pool.query(
    `INSERT INTO user_answers (id, attempt_id, question_id, selected_option, is_correct)
     VALUES (?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       selected_option = VALUES(selected_option),
       is_correct = VALUES(is_correct),
       updated_at = CURRENT_TIMESTAMP`,
    [answerId, attemptId, input.question_id, input.selected_option, isCorrect]
  );

  return {
    attempt_id: attemptId,
    question_id: input.question_id,
    selected_option: input.selected_option,
    saved: true
  };
}

// Modules 5 & 7: Submit quiz and return result breakdown
export async function submitQuizAttempt(attemptId: string, userId: string) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [attempts] = await conn.query<RowDataPacket[]>(
      'SELECT * FROM quiz_attempts WHERE id = ? FOR UPDATE',
      [attemptId]
    );
    const attempt = attempts[0];
    if (!attempt) throw new AppError('Attempt not found', 404);
    if (attempt.user_id !== userId) throw new AppError('Forbidden', 403);

    const [qCountRows] = await conn.query<RowDataPacket[]>(
      'SELECT COUNT(*) AS total FROM questions WHERE quiz_id = ?',
      [attempt.quiz_id]
    );
    const totalQuestions = Number(qCountRows[0]?.total ?? 0);

    const [ansStats] = await conn.query<RowDataPacket[]>(
      `SELECT
         COUNT(*) AS attempted_count,
         COALESCE(SUM(CASE WHEN is_correct = 1 THEN 1 ELSE 0 END), 0) AS correct_count
       FROM user_answers
       WHERE attempt_id = ?`,
      [attemptId]
    );

    const attemptedCount = Number(ansStats[0]?.attempted_count ?? 0);
    const correctCount = Number(ansStats[0]?.correct_count ?? 0);
    const wrongCount = Math.max(0, totalQuestions - correctCount);
    const scorePercent =
      totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;

    await conn.query(
      `UPDATE quiz_attempts
       SET status = 'completed',
           total_questions = ?,
           attempted_count = ?,
           correct_count = ?,
           wrong_count = ?,
           score_percent = ?,
           completed_at = NOW()
       WHERE id = ?`,
      [totalQuestions, attemptedCount, correctCount, wrongCount, scorePercent, attemptId]
    );

    await conn.commit();

    return {
      attempt_id: attemptId,
      quiz_id: attempt.quiz_id,
      total_questions: totalQuestions,
      attempted_count: attemptedCount,
      correct_count: correctCount,
      wrong_count: wrongCount,
      score_percent: scorePercent
    };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

export async function getAttemptResult(attemptId: string, userId: string) {
  const [attempts] = await pool.query<RowDataPacket[]>(
    `SELECT qa.*, q.title AS quiz_title, q.subject
     FROM quiz_attempts qa
     JOIN quizzes q ON q.id = qa.quiz_id
     WHERE qa.id = ? LIMIT 1`,
    [attemptId]
  );
  const attempt = attempts[0];
  if (!attempt) throw new AppError('Attempt not found', 404);
  if (attempt.user_id !== userId) throw new AppError('Forbidden', 403);

  const [review] = await pool.query<RowDataPacket[]>(
    `SELECT
       ques.id AS question_id,
       ques.question_text,
       ques.option_a,
       ques.option_b,
       ques.option_c,
       ques.option_d,
       ques.correct_answer,
       ques.explanation,
       ua.selected_option,
       ua.is_correct
     FROM questions ques
     LEFT JOIN user_answers ua
       ON ua.question_id = ques.id AND ua.attempt_id = ?
     WHERE ques.quiz_id = ?
     ORDER BY ques.id ASC`,
    [attemptId, attempt.quiz_id]
  );

  return { attempt, review };
}

export async function listUserAttempts(userId: string) {
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT qa.*, q.title AS quiz_title, q.subject
     FROM quiz_attempts qa
     JOIN quizzes q ON q.id = qa.quiz_id
     WHERE qa.user_id = ? AND qa.status = 'completed'
     ORDER BY qa.completed_at DESC`,
    [userId]
  );
  return rows;
}