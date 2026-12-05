import crypto from 'crypto';
import { RowDataPacket } from 'mysql2';
import { pool } from '../config/db';
import { AppError } from '../middleware/error.middleware';

export async function listQuizzes(filters: { subject?: string; difficulty?: string; search?: string }) {
  const conditions: string[] = [];
  const params: string[] = [];

  if (filters.subject && filters.subject !== 'All') {
    conditions.push('q.subject = ?');
    params.push(filters.subject);
  }
  if (filters.difficulty && filters.difficulty !== 'All') {
    conditions.push('q.difficulty = ?');
    params.push(filters.difficulty);
  }
  if (filters.search && filters.search.trim()) {
    conditions.push('(q.title LIKE ? OR q.description LIKE ? OR q.subject LIKE ?)');
    const term = `%${filters.search.trim()}%`;
    params.push(term, term, term);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT q.*, u.name AS creator_name, COUNT(ques.id) AS question_count
     FROM quizzes q
     JOIN users u ON u.id = q.creator_id
     LEFT JOIN questions ques ON ques.quiz_id = q.id
     ${whereClause}
     GROUP BY q.id
     ORDER BY q.created_at DESC`,
    params
  );
  return rows;
}

export async function getQuizById(quizId: string) {
  const [quizzes] = await pool.query<RowDataPacket[]>(
    `SELECT q.*, u.name AS creator_name
     FROM quizzes q
     JOIN users u ON u.id = q.creator_id
     WHERE q.id = ? LIMIT 1`,
    [quizId]
  );
  if (!quizzes[0]) {
    throw new AppError('Quiz not found', 404);
  }

  const [questions] = await pool.query<RowDataPacket[]>(
    `SELECT id, quiz_id, type, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation
     FROM questions
     WHERE quiz_id = ?
     ORDER BY id ASC`,
    [quizId]
  );

  return { ...quizzes[0], questions };
}

export async function createQuiz(
  creatorId: string,
  input: { title: string; description: string; subject: string; difficulty: 'Easy' | 'Medium' | 'Hard' }
) {
  const id = `quiz_${crypto.randomUUID().slice(0, 12)}`;
  await pool.query(
    'INSERT INTO quizzes (id, creator_id, title, description, subject, difficulty) VALUES (?, ?, ?, ?, ?, ?)',
    [id, creatorId, input.title, input.description, input.subject, input.difficulty]
  );
  const [rows] = await pool.query<RowDataPacket[]>('SELECT * FROM quizzes WHERE id = ?', [id]);
  return rows[0];
}

export async function updateQuiz(
  quizId: string,
  userId: string,
  input: Partial<{ title: string; description: string; subject: string; difficulty: 'Easy' | 'Medium' | 'Hard' }>
) {
  const [rows] = await pool.query<RowDataPacket[]>('SELECT creator_id FROM quizzes WHERE id = ?', [quizId]);
  if (!rows[0]) throw new AppError('Quiz not found', 404);
  if (rows[0].creator_id !== userId) throw new AppError('Forbidden: not quiz owner', 403);

  const fields: string[] = [];
  const params: string[] = [];
  if (input.title !== undefined) { fields.push('title = ?'); params.push(input.title); }
  if (input.description !== undefined) { fields.push('description = ?'); params.push(input.description); }
  if (input.subject !== undefined) { fields.push('subject = ?'); params.push(input.subject); }
  if (input.difficulty !== undefined) { fields.push('difficulty = ?'); params.push(input.difficulty); }

  if (fields.length > 0) {
    params.push(quizId);
    await pool.query(`UPDATE quizzes SET ${fields.join(', ')} WHERE id = ?`, params);
  }

  const [updated] = await pool.query<RowDataPacket[]>('SELECT * FROM quizzes WHERE id = ?', [quizId]);
  return updated[0];
}

export async function deleteQuiz(quizId: string, userId: string) {
  const [rows] = await pool.query<RowDataPacket[]>('SELECT creator_id FROM quizzes WHERE id = ?', [quizId]);
  if (!rows[0]) throw new AppError('Quiz not found', 404);
  if (rows[0].creator_id !== userId) throw new AppError('Forbidden: not quiz owner', 403);

  await pool.query('DELETE FROM quizzes WHERE id = ?', [quizId]);
}

export async function addQuestion(
  quizId: string,
  userId: string,
  input: {
    type: 'MCQ' | 'TF';
    question_text: string;
    option_a: string;
    option_b: string;
    option_c: string;
    option_d: string;
    correct_answer: 'A' | 'B' | 'C' | 'D';
    explanation: string;
  }
) {
  const [quizzes] = await pool.query<RowDataPacket[]>('SELECT creator_id FROM quizzes WHERE id = ?', [quizId]);
  if (!quizzes[0]) throw new AppError('Quiz not found', 404);
  if (quizzes[0].creator_id !== userId) throw new AppError('Forbidden: not quiz owner', 403);

  const id = `q_${crypto.randomUUID().slice(0, 12)}`;
  const optA = input.type === 'TF' ? 'True' : input.option_a;
  const optB = input.type === 'TF' ? 'False' : input.option_b;
  const optC = input.type === 'TF' ? '' : input.option_c;
  const optD = input.type === 'TF' ? '' : input.option_d;

  await pool.query(
    `INSERT INTO questions
     (id, quiz_id, type, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [id, quizId, input.type, input.question_text, optA, optB, optC, optD, input.correct_answer, input.explanation]
  );

  const [rows] = await pool.query<RowDataPacket[]>('SELECT * FROM questions WHERE id = ?', [id]);
  return rows[0];
}

export async function updateQuestion(
  questionId: string,
  userId: string,
  input: {
    type: 'MCQ' | 'TF';
    question_text: string;
    option_a: string;
    option_b: string;
    option_c: string;
    option_d: string;
    correct_answer: 'A' | 'B' | 'C' | 'D';
    explanation: string;
  }
) {
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT ques.id, q.creator_id
     FROM questions ques
     JOIN quizzes q ON q.id = ques.quiz_id
     WHERE ques.id = ? LIMIT 1`,
    [questionId]
  );
  if (!rows[0]) throw new AppError('Question not found', 404);
  if (rows[0].creator_id !== userId) throw new AppError('Forbidden: not quiz owner', 403);

  const optA = input.type === 'TF' ? 'True' : input.option_a;
  const optB = input.type === 'TF' ? 'False' : input.option_b;
  const optC = input.type === 'TF' ? '' : input.option_c;
  const optD = input.type === 'TF' ? '' : input.option_d;

  await pool.query(
    `UPDATE questions
     SET type = ?, question_text = ?, option_a = ?, option_b = ?, option_c = ?, option_d = ?, correct_answer = ?, explanation = ?
     WHERE id = ?`,
    [input.type, input.question_text, optA, optB, optC, optD, input.correct_answer, input.explanation, questionId]
  );

  const [updated] = await pool.query<RowDataPacket[]>('SELECT * FROM questions WHERE id = ?', [questionId]);
  return updated[0];
}

export async function deleteQuestion(questionId: string, userId: string) {
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT ques.id, q.creator_id
     FROM questions ques
     JOIN quizzes q ON q.id = ques.quiz_id
     WHERE ques.id = ? LIMIT 1`,
    [questionId]
  );
  if (!rows[0]) throw new AppError('Question not found', 404);
  if (rows[0].creator_id !== userId) throw new AppError('Forbidden: not quiz owner', 403);

  await pool.query('DELETE FROM questions WHERE id = ?', [questionId]);
}

// Module 4: Transactional JSON Bulk Upload (creates quiz + inserts questions + links creator)
export async function importQuizFromJson(
  creatorId: string,
  payload: {
    quizTitle: string;
    subject: string;
    difficulty: 'Easy' | 'Medium' | 'Hard';
    description: string;
    questions: Array<{
      type: 'MCQ' | 'TF';
      question_text: string;
      option_a: string;
      option_b: string;
      option_c: string;
      option_d: string;
      correct_answer: 'A' | 'B' | 'C' | 'D';
      explanation: string;
    }>;
  }
) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const quizId = `quiz_${crypto.randomUUID().slice(0, 12)}`;
    await conn.query(
      'INSERT INTO quizzes (id, creator_id, title, description, subject, difficulty) VALUES (?, ?, ?, ?, ?, ?)',
      [quizId, creatorId, payload.quizTitle, payload.description, payload.subject, payload.difficulty]
    );

    for (const q of payload.questions) {
      const qId = `q_${crypto.randomUUID().slice(0, 12)}`;
      const optA = q.type === 'TF' ? 'True' : q.option_a;
      const optB = q.type === 'TF' ? 'False' : q.option_b;
      const optC = q.type === 'TF' ? '' : q.option_c;
      const optD = q.type === 'TF' ? '' : q.option_d;

      await conn.query(
        `INSERT INTO questions
         (id, quiz_id, type, question_text, option_a, option_b, option_c, option_d, correct_answer, explanation)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [qId, quizId, q.type, q.question_text, optA, optB, optC, optD, q.correct_answer, q.explanation]
      );
    }

    await conn.commit();
    return { quiz_id: quizId, title: payload.quizTitle, imported_questions: payload.questions.length };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}