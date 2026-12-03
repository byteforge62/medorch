// Fixture constants shared by the seed (Node) and the Playwright suite
export const FIXTURE_PASSWORD = 'QaPass!2345';

export const ACCOUNT_EMAILS = {
  admin: 'qa.admin@medorch.test',
  doctor: 'qa.doctor@medorch.test',
  ot: 'qa.ot@medorch.test',
  patientOne: 'qa.patient.one@medorch.test',
  patientTwo: 'qa.patient.two@medorch.test',
} as const;
