// Real figures behind the 3D views, read from the project repositories on 22 December 2026.

// rag-paper-assistant: chunks per paper (51 papers, 1,834 chunks), largest first.
export const PAPER_CHUNKS = [115, 74, 72, 64, 64, 62, 59, 58, 57, 56, 53, 52, 49, 45, 45, 45, 35, 35, 34, 34, 34, 34, 33, 32, 31, 30, 29, 28, 28, 27, 26, 26, 26, 25, 25, 25, 24, 23, 23, 23, 22, 22, 22, 19, 16, 15, 13, 13, 12, 11, 9];

// Papers that supplied the evidence for three evaluation questions (positions in PAPER_CHUNKS).
export const EVIDENCE = [
  [29, 22, 25, 24, 34], // q001
  [42, 8, 20, 31, 40], // q024
  [], // q007: off-topic question, the assistant declined to answer
];

// steg-fraud-detection: fraud rate by meter history.
export const METERS = [
  { clients: 112891, rate: 0.029 }, // meter never replaced
  { clients: 22602, rate: 0.189 }, // meter replaced at least once
];
