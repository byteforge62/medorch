import type { UserRole } from "@/generated/prisma/enums";
import {
  countSymptomTagsWithRegion,
  createConsultationRecord,
  deleteLegacySymptomTags,
  createDepartmentByName,
  createSymptomTags,
  findActiveDepartments,
  findAssignedConsultations,
  findConsultationById,
  findConsultationsForDoctor,
  findConsultationsForPatientUserId,
  findDepartmentByName,
  findDoctorAccessContext,
  findPatientByUserId,
  findSymptomTags,
  findSymptomTagsByIds,
  findTriageQueue,
  updateConsultationTriageRecord,
} from "@/server/repositories/triage.repository";
import type {
  AssignTriageInput,
  CreateConsultationInput,
  ReferConsultationInput,
} from "@/server/validation/triage.validation";

type Actor = { id: string; role: UserRole };

const GENERAL_MEDICINE_NAME = "General Medicine";

/// Departments used by the symptom triage layer. Missing ones are created.
const TRIAGE_DEPARTMENTS: { name: string; description: string }[] = [
  { name: "Cardiology", description: "Heart and circulation care." },
  { name: "Pulmonology", description: "Lung and breathing care." },
  { name: "Gastroenterology", description: "Stomach, gut and liver care." },
  { name: "Orthopedics", description: "Bone, joint and muscle care." },
  { name: "Neurology", description: "Brain, nerve and headache care." },
  { name: "Dermatology", description: "Skin, hair and nail care." },
  { name: "ENT", description: "Ear, nose and throat care." },
  { name: "Ophthalmology", description: "Eye care." },
  { name: "Urology", description: "Kidney, urinary and male reproductive care." },
  { name: "Gynecology", description: "Women's health and pregnancy care." },
  {
    name: GENERAL_MEDICINE_NAME,
    description: "First point of care for general and unclear problems.",
  },
];

/// Everyday symptoms and common conditions, mapped to the body map region
/// slug and to a standard hospital department. Ultra-rare diseases are left
/// out on purpose.
const DEFAULT_SYMPTOM_TAGS: {
  regionSlug: string;
  bodyArea: string;
  keyword: string;
  department: string;
}[] = [
  // Head and face (external)
  { regionSlug: "head_face", bodyArea: "Head and face", keyword: "Headache", department: "Neurology" },
  { regionSlug: "head_face", bodyArea: "Head and face", keyword: "Migraine", department: "Neurology" },
  { regionSlug: "head_face", bodyArea: "Head and face", keyword: "Face rash", department: "Dermatology" },
  { regionSlug: "head_face", bodyArea: "Head and face", keyword: "Hair loss", department: "Dermatology" },
  { regionSlug: "head_face", bodyArea: "Head and face", keyword: "Facial swelling", department: "General Medicine" },
  { regionSlug: "head_face", bodyArea: "Head and face", keyword: "Jaw pain", department: "ENT" },
  { regionSlug: "head_face", bodyArea: "Head and face", keyword: "Toothache", department: "General Medicine" },
  // Eyes and ears (external)
  { regionSlug: "eyes_ears", bodyArea: "Eyes and ears", keyword: "Blurred vision", department: "Ophthalmology" },
  { regionSlug: "eyes_ears", bodyArea: "Eyes and ears", keyword: "Eye pain", department: "Ophthalmology" },
  { regionSlug: "eyes_ears", bodyArea: "Eyes and ears", keyword: "Red eye", department: "Ophthalmology" },
  { regionSlug: "eyes_ears", bodyArea: "Eyes and ears", keyword: "Watery eyes", department: "Ophthalmology" },
  { regionSlug: "eyes_ears", bodyArea: "Eyes and ears", keyword: "Eye discharge", department: "Ophthalmology" },
  { regionSlug: "eyes_ears", bodyArea: "Eyes and ears", keyword: "Ear pain", department: "ENT" },
  { regionSlug: "eyes_ears", bodyArea: "Eyes and ears", keyword: "Hearing loss", department: "ENT" },
  { regionSlug: "eyes_ears", bodyArea: "Eyes and ears", keyword: "Ringing in ears", department: "ENT" },
  { regionSlug: "eyes_ears", bodyArea: "Eyes and ears", keyword: "Ear discharge", department: "ENT" },
  // Throat and neck (external)
  { regionSlug: "throat_neck", bodyArea: "Throat and neck", keyword: "Sore throat", department: "ENT" },
  { regionSlug: "throat_neck", bodyArea: "Throat and neck", keyword: "Hoarse voice", department: "ENT" },
  { regionSlug: "throat_neck", bodyArea: "Throat and neck", keyword: "Blocked nose", department: "ENT" },
  { regionSlug: "throat_neck", bodyArea: "Throat and neck", keyword: "Nosebleed", department: "ENT" },
  { regionSlug: "throat_neck", bodyArea: "Throat and neck", keyword: "Sinus pressure", department: "ENT" },
  { regionSlug: "throat_neck", bodyArea: "Throat and neck", keyword: "Trouble swallowing", department: "ENT" },
  { regionSlug: "throat_neck", bodyArea: "Throat and neck", keyword: "Neck pain", department: "Orthopedics" },
  { regionSlug: "throat_neck", bodyArea: "Throat and neck", keyword: "Neck stiffness", department: "Orthopedics" },
  { regionSlug: "throat_neck", bodyArea: "Throat and neck", keyword: "Swollen glands", department: "General Medicine" },
  { regionSlug: "throat_neck", bodyArea: "Throat and neck", keyword: "Thyroid swelling", department: "General Medicine" },
  // Shoulders
  { regionSlug: "shoulders", bodyArea: "Shoulders", keyword: "Shoulder pain", department: "Orthopedics" },
  { regionSlug: "shoulders", bodyArea: "Shoulders", keyword: "Frozen shoulder", department: "Orthopedics" },
  { regionSlug: "shoulders", bodyArea: "Shoulders", keyword: "Shoulder stiffness", department: "Orthopedics" },
  { regionSlug: "shoulders", bodyArea: "Shoulders", keyword: "Shoulder injury", department: "Orthopedics" },
  // Chest (external)
  { regionSlug: "chest", bodyArea: "Chest", keyword: "Chest pain", department: "Cardiology" },
  { regionSlug: "chest", bodyArea: "Chest", keyword: "Chest tightness", department: "Cardiology" },
  { regionSlug: "chest", bodyArea: "Chest", keyword: "Chest wall pain", department: "Orthopedics" },
  { regionSlug: "chest", bodyArea: "Chest", keyword: "Chest injury", department: "General Medicine" },
  { regionSlug: "chest", bodyArea: "Chest", keyword: "Breast pain", department: "Gynecology" },
  { regionSlug: "chest", bodyArea: "Chest", keyword: "Breast lump", department: "General Medicine" },
  // Upper arms
  { regionSlug: "upper_arms", bodyArea: "Upper arms", keyword: "Upper arm pain", department: "Orthopedics" },
  { regionSlug: "upper_arms", bodyArea: "Upper arms", keyword: "Arm injury", department: "Orthopedics" },
  { regionSlug: "upper_arms", bodyArea: "Upper arms", keyword: "Arm swelling", department: "General Medicine" },
  { regionSlug: "upper_arms", bodyArea: "Upper arms", keyword: "Muscle pull in arm", department: "Orthopedics" },
  // Lower arms
  { regionSlug: "lower_arms", bodyArea: "Lower arms", keyword: "Elbow pain", department: "Orthopedics" },
  { regionSlug: "lower_arms", bodyArea: "Lower arms", keyword: "Forearm pain", department: "Orthopedics" },
  { regionSlug: "lower_arms", bodyArea: "Lower arms", keyword: "Wrist pain", department: "Orthopedics" },
  { regionSlug: "lower_arms", bodyArea: "Lower arms", keyword: "Wrist sprain", department: "Orthopedics" },
  { regionSlug: "lower_arms", bodyArea: "Lower arms", keyword: "Arm numbness", department: "Neurology" },
  // Hands
  { regionSlug: "hands", bodyArea: "Hands", keyword: "Hand pain", department: "Orthopedics" },
  { regionSlug: "hands", bodyArea: "Hands", keyword: "Finger stiffness", department: "Orthopedics" },
  { regionSlug: "hands", bodyArea: "Hands", keyword: "Hand numbness", department: "Neurology" },
  { regionSlug: "hands", bodyArea: "Hands", keyword: "Hand tremor", department: "Neurology" },
  { regionSlug: "hands", bodyArea: "Hands", keyword: "Hand rash", department: "Dermatology" },
  { regionSlug: "hands", bodyArea: "Hands", keyword: "Nail infection", department: "Dermatology" },
  { regionSlug: "hands", bodyArea: "Hands", keyword: "Hand swelling", department: "General Medicine" },
  // Abdomen (external)
  { regionSlug: "abdomen", bodyArea: "Abdomen", keyword: "Stomach pain", department: "Gastroenterology" },
  { regionSlug: "abdomen", bodyArea: "Abdomen", keyword: "Abdominal cramps", department: "Gastroenterology" },
  { regionSlug: "abdomen", bodyArea: "Abdomen", keyword: "Bloating", department: "Gastroenterology" },
  { regionSlug: "abdomen", bodyArea: "Abdomen", keyword: "Indigestion", department: "Gastroenterology" },
  { regionSlug: "abdomen", bodyArea: "Abdomen", keyword: "Diarrhea", department: "Gastroenterology" },
  { regionSlug: "abdomen", bodyArea: "Abdomen", keyword: "Constipation", department: "Gastroenterology" },
  { regionSlug: "abdomen", bodyArea: "Abdomen", keyword: "Vomiting", department: "Gastroenterology" },
  { regionSlug: "abdomen", bodyArea: "Abdomen", keyword: "Nausea", department: "Gastroenterology" },
  { regionSlug: "abdomen", bodyArea: "Abdomen", keyword: "Loss of appetite", department: "Gastroenterology" },
  // Upper back
  { regionSlug: "upper_back", bodyArea: "Upper back", keyword: "Upper back pain", department: "Orthopedics" },
  { regionSlug: "upper_back", bodyArea: "Upper back", keyword: "Back muscle strain", department: "Orthopedics" },
  { regionSlug: "upper_back", bodyArea: "Upper back", keyword: "Shoulder blade pain", department: "Orthopedics" },
  // Lower back
  { regionSlug: "lower_back", bodyArea: "Lower back", keyword: "Lower back pain", department: "Orthopedics" },
  { regionSlug: "lower_back", bodyArea: "Lower back", keyword: "Back stiffness", department: "Orthopedics" },
  { regionSlug: "lower_back", bodyArea: "Lower back", keyword: "Sciatica", department: "Orthopedics" },
  { regionSlug: "lower_back", bodyArea: "Lower back", keyword: "Slipped disc", department: "Orthopedics" },
  // Pelvis and hips (external)
  { regionSlug: "pelvis", bodyArea: "Pelvis and hips", keyword: "Hip pain", department: "Orthopedics" },
  { regionSlug: "pelvis", bodyArea: "Pelvis and hips", keyword: "Pelvic pain", department: "Gynecology" },
  { regionSlug: "pelvis", bodyArea: "Pelvis and hips", keyword: "Groin pain", department: "Urology" },
  { regionSlug: "pelvis", bodyArea: "Pelvis and hips", keyword: "Painful urination", department: "Urology" },
  { regionSlug: "pelvis", bodyArea: "Pelvis and hips", keyword: "Frequent urination", department: "Urology" },
  { regionSlug: "pelvis", bodyArea: "Pelvis and hips", keyword: "Blood in urine", department: "Urology" },
  { regionSlug: "pelvis", bodyArea: "Pelvis and hips", keyword: "Testicle pain", department: "Urology" },
  { regionSlug: "pelvis", bodyArea: "Pelvis and hips", keyword: "Genital itching", department: "Urology" },
  { regionSlug: "pelvis", bodyArea: "Pelvis and hips", keyword: "Genital discharge", department: "Urology" },
  { regionSlug: "pelvis", bodyArea: "Pelvis and hips", keyword: "Menstrual cramps", department: "Gynecology" },
  { regionSlug: "pelvis", bodyArea: "Pelvis and hips", keyword: "Irregular periods", department: "Gynecology" },
  { regionSlug: "pelvis", bodyArea: "Pelvis and hips", keyword: "Vaginal discharge", department: "Gynecology" },
  { regionSlug: "pelvis", bodyArea: "Pelvis and hips", keyword: "Pregnancy symptoms", department: "Gynecology" },
  // Legs and knees
  { regionSlug: "knee_joint", bodyArea: "Legs and knees", keyword: "Knee pain", department: "Orthopedics" },
  { regionSlug: "knee_joint", bodyArea: "Legs and knees", keyword: "Knee swelling", department: "Orthopedics" },
  { regionSlug: "knee_joint", bodyArea: "Legs and knees", keyword: "Knee stiffness", department: "Orthopedics" },
  { regionSlug: "knee_joint", bodyArea: "Legs and knees", keyword: "Knee injury", department: "Orthopedics" },
  { regionSlug: "knee_joint", bodyArea: "Legs and knees", keyword: "Leg pain", department: "Orthopedics" },
  { regionSlug: "knee_joint", bodyArea: "Legs and knees", keyword: "Calf muscle cramp", department: "Orthopedics" },
  { regionSlug: "knee_joint", bodyArea: "Legs and knees", keyword: "Shin pain", department: "Orthopedics" },
  { regionSlug: "knee_joint", bodyArea: "Legs and knees", keyword: "Leg swelling", department: "General Medicine" },
  { regionSlug: "knee_joint", bodyArea: "Legs and knees", keyword: "Varicose veins", department: "General Medicine" },
  // Feet
  { regionSlug: "feet", bodyArea: "Feet", keyword: "Foot pain", department: "Orthopedics" },
  { regionSlug: "feet", bodyArea: "Feet", keyword: "Ankle pain", department: "Orthopedics" },
  { regionSlug: "feet", bodyArea: "Feet", keyword: "Ankle sprain", department: "Orthopedics" },
  { regionSlug: "feet", bodyArea: "Feet", keyword: "Heel pain", department: "Orthopedics" },
  { regionSlug: "feet", bodyArea: "Feet", keyword: "Toe pain", department: "Orthopedics" },
  { regionSlug: "feet", bodyArea: "Feet", keyword: "Ingrown toenail", department: "Dermatology" },
  { regionSlug: "feet", bodyArea: "Feet", keyword: "Foot swelling", department: "General Medicine" },
  // Brain and nerves (internal)
  { regionSlug: "head_neuro", bodyArea: "Brain and nerves", keyword: "Headache", department: "Neurology" },
  { regionSlug: "head_neuro", bodyArea: "Brain and nerves", keyword: "Dizziness", department: "Neurology" },
  { regionSlug: "head_neuro", bodyArea: "Brain and nerves", keyword: "Fainting", department: "Neurology" },
  { regionSlug: "head_neuro", bodyArea: "Brain and nerves", keyword: "Seizure", department: "Neurology" },
  { regionSlug: "head_neuro", bodyArea: "Brain and nerves", keyword: "Memory loss", department: "Neurology" },
  { regionSlug: "head_neuro", bodyArea: "Brain and nerves", keyword: "Numbness in hands", department: "Neurology" },
  { regionSlug: "head_neuro", bodyArea: "Brain and nerves", keyword: "Numbness in feet", department: "Neurology" },
  { regionSlug: "head_neuro", bodyArea: "Brain and nerves", keyword: "Tingling in feet", department: "Neurology" },
  { regionSlug: "head_neuro", bodyArea: "Brain and nerves", keyword: "Muscle weakness", department: "Neurology" },
  { regionSlug: "head_neuro", bodyArea: "Brain and nerves", keyword: "Sleep problems", department: "Neurology" },
  // Heart (internal)
  { regionSlug: "chest_heart", bodyArea: "Heart", keyword: "Chest pain", department: "Cardiology" },
  { regionSlug: "chest_heart", bodyArea: "Heart", keyword: "Palpitations", department: "Cardiology" },
  { regionSlug: "chest_heart", bodyArea: "Heart", keyword: "High blood pressure", department: "Cardiology" },
  { regionSlug: "chest_heart", bodyArea: "Heart", keyword: "Irregular heartbeat", department: "Cardiology" },
  { regionSlug: "chest_heart", bodyArea: "Heart", keyword: "Chest tightness on walking", department: "Cardiology" },
  { regionSlug: "chest_heart", bodyArea: "Heart", keyword: "Swelling in ankles", department: "Cardiology" },
  // Lungs (internal)
  { regionSlug: "chest_lungs", bodyArea: "Lungs", keyword: "Cough", department: "Pulmonology" },
  { regionSlug: "chest_lungs", bodyArea: "Lungs", keyword: "Dry cough", department: "Pulmonology" },
  { regionSlug: "chest_lungs", bodyArea: "Lungs", keyword: "Shortness of breath", department: "Pulmonology" },
  { regionSlug: "chest_lungs", bodyArea: "Lungs", keyword: "Wheezing", department: "Pulmonology" },
  { regionSlug: "chest_lungs", bodyArea: "Lungs", keyword: "Asthma symptoms", department: "Pulmonology" },
  { regionSlug: "chest_lungs", bodyArea: "Lungs", keyword: "Chest tightness", department: "Pulmonology" },
  { regionSlug: "chest_lungs", bodyArea: "Lungs", keyword: "Phlegm", department: "Pulmonology" },
  { regionSlug: "chest_lungs", bodyArea: "Lungs", keyword: "Repeated chest infection", department: "Pulmonology" },
  // Stomach and gut (internal)
  { regionSlug: "abdomen_stomach", bodyArea: "Stomach and gut", keyword: "Stomach pain", department: "Gastroenterology" },
  { regionSlug: "abdomen_stomach", bodyArea: "Stomach and gut", keyword: "Acidity", department: "Gastroenterology" },
  { regionSlug: "abdomen_stomach", bodyArea: "Stomach and gut", keyword: "Heartburn", department: "Gastroenterology" },
  { regionSlug: "abdomen_stomach", bodyArea: "Stomach and gut", keyword: "Bloating", department: "Gastroenterology" },
  { regionSlug: "abdomen_stomach", bodyArea: "Stomach and gut", keyword: "Nausea", department: "Gastroenterology" },
  { regionSlug: "abdomen_stomach", bodyArea: "Stomach and gut", keyword: "Vomiting", department: "Gastroenterology" },
  { regionSlug: "abdomen_stomach", bodyArea: "Stomach and gut", keyword: "Diarrhea", department: "Gastroenterology" },
  { regionSlug: "abdomen_stomach", bodyArea: "Stomach and gut", keyword: "Constipation", department: "Gastroenterology" },
  { regionSlug: "abdomen_stomach", bodyArea: "Stomach and gut", keyword: "Blood in stool", department: "Gastroenterology" },
  // Liver (internal)
  { regionSlug: "abdomen_liver", bodyArea: "Liver", keyword: "Liver pain", department: "Gastroenterology" },
  { regionSlug: "abdomen_liver", bodyArea: "Liver", keyword: "Jaundice", department: "Gastroenterology" },
  { regionSlug: "abdomen_liver", bodyArea: "Liver", keyword: "Fatty liver", department: "Gastroenterology" },
  { regionSlug: "abdomen_liver", bodyArea: "Liver", keyword: "Hepatitis symptoms", department: "Gastroenterology" },
  { regionSlug: "abdomen_liver", bodyArea: "Liver", keyword: "Right upper abdomen pain", department: "Gastroenterology" },
  // Kidneys and urinary (internal)
  { regionSlug: "abdomen_kidneys", bodyArea: "Kidneys and urinary", keyword: "Kidney pain", department: "Urology" },
  { regionSlug: "abdomen_kidneys", bodyArea: "Kidneys and urinary", keyword: "Kidney stone pain", department: "Urology" },
  { regionSlug: "abdomen_kidneys", bodyArea: "Kidneys and urinary", keyword: "Urine infection", department: "Urology" },
  { regionSlug: "abdomen_kidneys", bodyArea: "Kidneys and urinary", keyword: "Burning urination", department: "Urology" },
  { regionSlug: "abdomen_kidneys", bodyArea: "Kidneys and urinary", keyword: "Blood in urine", department: "Urology" },
  { regionSlug: "abdomen_kidneys", bodyArea: "Kidneys and urinary", keyword: "Frequent urination", department: "Urology" },
  { regionSlug: "abdomen_kidneys", bodyArea: "Kidneys and urinary", keyword: "Flank pain", department: "Urology" },
  // Reproductive and pelvic (internal)
  { regionSlug: "pelvis_reproductive", bodyArea: "Reproductive and pelvic", keyword: "Pelvic pain", department: "Gynecology" },
  { regionSlug: "pelvis_reproductive", bodyArea: "Reproductive and pelvic", keyword: "Menstrual cramps", department: "Gynecology" },
  { regionSlug: "pelvis_reproductive", bodyArea: "Reproductive and pelvic", keyword: "Heavy periods", department: "Gynecology" },
  { regionSlug: "pelvis_reproductive", bodyArea: "Reproductive and pelvic", keyword: "Irregular periods", department: "Gynecology" },
  { regionSlug: "pelvis_reproductive", bodyArea: "Reproductive and pelvic", keyword: "Pregnancy symptoms", department: "Gynecology" },
  { regionSlug: "pelvis_reproductive", bodyArea: "Reproductive and pelvic", keyword: "Trouble conceiving", department: "Gynecology" },
  { regionSlug: "pelvis_reproductive", bodyArea: "Reproductive and pelvic", keyword: "Testicle pain", department: "Urology" },
  { regionSlug: "pelvis_reproductive", bodyArea: "Reproductive and pelvic", keyword: "Genital itching", department: "Urology" },
  { regionSlug: "pelvis_reproductive", bodyArea: "Reproductive and pelvic", keyword: "Genital discharge", department: "Urology" },
  { regionSlug: "pelvis_reproductive", bodyArea: "Reproductive and pelvic", keyword: "Painful urination", department: "Urology" },
  // Whole body (fallback)
  { regionSlug: "whole_body", bodyArea: "Whole body", keyword: "Fever", department: "General Medicine" },
  { regionSlug: "whole_body", bodyArea: "Whole body", keyword: "Body ache", department: "General Medicine" },
  { regionSlug: "whole_body", bodyArea: "Whole body", keyword: "Tiredness", department: "General Medicine" },
  { regionSlug: "whole_body", bodyArea: "Whole body", keyword: "Weight loss", department: "General Medicine" },
  { regionSlug: "whole_body", bodyArea: "Whole body", keyword: "Cold and flu", department: "General Medicine" },
  { regionSlug: "whole_body", bodyArea: "Whole body", keyword: "Allergy", department: "General Medicine" },
  { regionSlug: "whole_body", bodyArea: "Whole body", keyword: "Skin rash", department: "Dermatology" },
  { regionSlug: "whole_body", bodyArea: "Whole body", keyword: "Itching", department: "Dermatology" },
  { regionSlug: "whole_body", bodyArea: "Whole body", keyword: "Acne", department: "Dermatology" },
  { regionSlug: "whole_body", bodyArea: "Whole body", keyword: "Eczema flare", department: "Dermatology" },
];

async function ensureGeneralMedicineDepartment() {
  const existing = await findDepartmentByName(GENERAL_MEDICINE_NAME);

  if (existing) {
    return existing;
  }

  return createDepartmentByName(
    GENERAL_MEDICINE_NAME,
    "First point of care for general and unclear problems.",
  );
}

async function ensureTriageDepartments() {
  const departments = await findActiveDepartments();
  const byName = new Map(
    departments.map((department) => [
      department.name.toLowerCase(),
      department.id,
    ]),
  );

  for (const seed of TRIAGE_DEPARTMENTS) {
    if (byName.has(seed.name.toLowerCase())) continue;
    const existing = await findDepartmentByName(seed.name);
    const department =
      existing ?? (await createDepartmentByName(seed.name, seed.description));
    byName.set(seed.name.toLowerCase(), department.id);
  }

  return byName;
}

async function ensureDefaultSymptomTags() {
  if ((await countSymptomTagsWithRegion()) > 0) {
    return;
  }

  // Remove the first generation of tags that had no body map region.
  await deleteLegacySymptomTags();

  const departmentIds = await ensureTriageDepartments();
  const tags: {
    regionSlug: string;
    keyword: string;
    bodyArea: string;
    departmentId: string;
  }[] = [];

  for (const tag of DEFAULT_SYMPTOM_TAGS) {
    const departmentId = departmentIds.get(tag.department.toLowerCase());
    if (!departmentId) continue;
    tags.push({
      regionSlug: tag.regionSlug,
      keyword: tag.keyword,
      bodyArea: tag.bodyArea,
      departmentId,
    });
  }

  if (tags.length > 0) {
    await createSymptomTags(tags);
  }
}

export async function listSymptomTags(query?: string) {
  await ensureDefaultSymptomTags();
  const tags = await findSymptomTags(query?.trim() || undefined);

  return tags.map((tag) => ({
    id: tag.id,
    regionSlug: tag.regionSlug,
    keyword: tag.keyword,
    bodyArea: tag.bodyArea,
    departmentId: tag.departmentId,
    departmentName: tag.department.name,
  }));
}

export async function listTriageFilterOptions() {
  const departments = await findActiveDepartments();
  return { departments };
}

export async function createConsultation(
  userId: string,
  input: CreateConsultationInput,
) {
  const patient = await findPatientByUserId(userId);

  if (!patient) {
    throw new Error("PATIENT_NOT_FOUND");
  }

  let departmentId: string | null = null;
  let selectedTags: string[] = [];

  if (input.notSure) {
    const general = await ensureGeneralMedicineDepartment();
    departmentId = general.id;
  } else if (input.selectedTagIds.length > 0) {
    await ensureDefaultSymptomTags();
    const tags = await findSymptomTagsByIds(input.selectedTagIds);

    if (tags.length === 0) {
      throw new Error("SYMPTOM_TAG_NOT_FOUND");
    }

    // The department with the most votes wins; ties go to the first pick.
    const counts = new Map<string, number>();
    for (const tag of tags) {
      if (!tag.department.isActive) continue;
      counts.set(tag.departmentId, (counts.get(tag.departmentId) ?? 0) + 1);
    }

    const sorted = [...counts.entries()].sort((a, b) => b[1] - a[1]);
    departmentId = sorted[0]?.[0] ?? null;
    selectedTags = tags.map((tag) => tag.keyword);
  }

  const status = departmentId ? "ASSIGNED" : "PENDING_TRIAGE";

  return createConsultationRecord({
    patientId: patient.id,
    chiefComplaint: input.chiefComplaint,
    selectedTags,
    departmentId,
    doctorId: null,
    status,
    actorUserId: userId,
  });
}

export async function listConsultationsForPatient(userId: string) {
  return findConsultationsForPatientUserId(userId);
}

export async function listTriageQueue() {
  return findTriageQueue();
}

export async function listConsultationsForStaff(actor: Actor) {
  if (actor.role === "DOCTOR") {
    const doctor = await findDoctorAccessContext(actor.id);

    return findConsultationsForDoctor({
      doctorId: actor.id,
      departmentId: doctor?.doctorProfile?.departmentId ?? null,
    });
  }

  if (actor.role === "ADMIN" || actor.role === "OT_STAFF") {
    return findAssignedConsultations();
  }

  return [];
}

async function assertActiveDepartment(departmentId: string) {
  const departments = await findActiveDepartments();
  const department = departments.find((item) => item.id === departmentId);

  if (!department) {
    throw new Error("DEPARTMENT_NOT_FOUND");
  }
}

async function assertDoctor(doctorId: string) {
  const doctor = await findDoctorAccessContext(doctorId);

  if (
    !doctor ||
    doctor.role !== "DOCTOR" ||
    doctor.status !== "ACTIVE"
  ) {
    throw new Error("DOCTOR_NOT_FOUND");
  }
}

export async function assignConsultationTriage(
  consultationId: string,
  actor: Actor,
  input: AssignTriageInput,
) {
  const consultation = await findConsultationById(consultationId);

  if (!consultation) {
    throw new Error("CONSULTATION_NOT_FOUND");
  }

  await assertActiveDepartment(input.departmentId);

  const doctorId = input.doctorId ?? null;
  if (doctorId) {
    await assertDoctor(doctorId);
  }

  return updateConsultationTriageRecord({
    consultationId,
    actorId: actor.id,
    type: "TRIAGE_ASSIGNED",
    fromDepartmentId: consultation.departmentId,
    toDepartmentId: input.departmentId,
    fromDoctorId: consultation.doctorId,
    toDoctorId: doctorId,
    note: input.note ?? null,
    status: "ASSIGNED",
  });
}

export async function referConsultation(
  consultationId: string,
  actor: Actor,
  input: ReferConsultationInput,
) {
  const consultation = await findConsultationById(consultationId);

  if (!consultation) {
    throw new Error("CONSULTATION_NOT_FOUND");
  }

  if (
    actor.role !== "ADMIN" &&
    actor.role !== "OT_STAFF" &&
    consultation.doctorId !== actor.id
  ) {
    throw new Error("CONSULTATION_FORBIDDEN");
  }

  if (
    consultation.status === "COMPLETED" ||
    consultation.status === "CANCELLED"
  ) {
    throw new Error("CONSULTATION_CLOSED");
  }

  await assertActiveDepartment(input.departmentId);

  const doctorId = input.doctorId ?? null;
  if (doctorId) {
    await assertDoctor(doctorId);
  }

  if (
    consultation.departmentId === input.departmentId &&
    consultation.doctorId === doctorId
  ) {
    throw new Error("REFERRAL_SAME_TARGET");
  }

  return updateConsultationTriageRecord({
    consultationId,
    actorId: actor.id,
    type: "REFERRED",
    fromDepartmentId: consultation.departmentId,
    toDepartmentId: input.departmentId,
    fromDoctorId: consultation.doctorId,
    toDoctorId: doctorId,
    note: input.reason ?? null,
    status: "ASSIGNED",
  });
}

export async function getConsultationDetail(id: string, actor: Actor) {
  const consultation = await findConsultationById(id);

  if (!consultation) {
    throw new Error("CONSULTATION_NOT_FOUND");
  }

  if (actor.role === "PATIENT" && consultation.patient.userId !== actor.id) {
    throw new Error("CONSULTATION_FORBIDDEN");
  }

  return consultation;
}
