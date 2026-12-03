import express from 'express';
import {
  generateInterviewQuestion,
} from '../controllers/interviewController.js';
import {
  startInterviewSession,
  generateNextInterviewQuestion,
  evaluateSessionInterviewAnswer,
  getFinalInterviewReport,
  getInterviewSession,
} from '../controllers/interviewSessionController.js';

const router = express.Router();

router.post('/generate-question', generateInterviewQuestion);
router.post('/start', startInterviewSession);
router.post('/next-question', generateNextInterviewQuestion);
router.post('/evaluate-answer', evaluateSessionInterviewAnswer);
router.post('/final-report', getFinalInterviewReport);
router.get('/:id', getInterviewSession);

export default router;