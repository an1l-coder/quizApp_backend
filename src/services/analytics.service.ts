import { RowDataPacket } from 'mysql2';
import { pool } from '../config/db';

// Module 8: GET /analytics/dashboard
export async function getUserAnalyticsDashboard(userId: string) {
  const [summaryRows] = await pool.query<RowDataPacket[]>(
    `SELECT
       COUNT(*) AS quizzes_attempted,
       COALESCE(SUM(attempted_count), 0) AS questions_solved,
       COALESCE(SUM(correct_count), 0) AS correct_answers
     FROM quiz_attempts
     WHERE user_id = ? AND status = 'completed'`,
    [userId]
  );

  const quizzesAttempted = Number(summaryRows[0]?.quizzes_attempted ?? 0);
  const questionsSolved = Number(summaryRows[0]?.questions_solved ?? 0);
  const correctAnswers = Number(summaryRows[0]?.correct_answers ?? 0);
  const accuracyPercent =
    questionsSolved > 0 ? Math.round((correctAnswers / questionsSolved) * 100) : 0;

  const [subjectRows] = await pool.query<RowDataPacket[]>(
    `SELECT
       q.subject,
       COUNT(qa.id) AS quizzes,
       COALESCE(SUM(qa.attempted_count), 0) AS attempted,
       COALESCE(SUM(qa.correct_count), 0) AS correct
     FROM quiz_attempts qa
     JOIN quizzes q ON q.id = qa.quiz_id
     WHERE qa.user_id = ? AND qa.status = 'completed'
     GROUP BY q.subject
     ORDER BY q.subject ASC`,
    [userId]
  );

  const subjectBreakdown = subjectRows.map((row) => {
    const attempted = Number(row.attempted ?? 0);
    const correct = Number(row.correct ?? 0);
    return {
      subject: String(row.subject),
      quizzes: Number(row.quizzes ?? 0),
      attempted,
      correct,
      accuracy: attempted > 0 ? Math.round((correct / attempted) * 100) : 0
    };
  });

  return {
    quizzes_attempted: quizzesAttempted,
    questions_solved: questionsSolved,
    correct_answers: correctAnswers,
    accuracy_percent: accuracyPercent,
    subject_breakdown: subjectBreakdown
  };
}