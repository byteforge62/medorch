import { prisma } from "@/server/db/prisma";

export async function findDoctors() {
  return prisma.doctorProfile.findMany({
    orderBy: {
      createdAt: "desc",
    },
    select: {
      id: true,
      userId: true,
      departmentId: true,
      specialization: true,
      licenseNumber: true,
      createdAt: true,
      updatedAt: true,

      user: {
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          status: true,
        },
      },

      department: {
        select: {
          id: true,
          name: true,
        },
      },
    },
  });
}

export async function findDoctorDepartmentIdByUserId(userId: string) {
  const profile = await prisma.doctorProfile.findUnique({
    where: { userId },
    select: { departmentId: true },
  });

  return profile?.departmentId ?? null;
}

export async function findDoctorById(id: string) {
  return prisma.doctorProfile.findUnique({
    where: {
      id,
    },
    select: {
      id: true,
      userId: true,
      departmentId: true,
      specialization: true,
      licenseNumber: true,
      createdAt: true,
      updatedAt: true,

      user: {
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          status: true,
        },
      },

      department: {
        select: {
          id: true,
          name: true,
        },
      },
    },
  });
}

export async function createDoctorProfile(data: {
  userId: string;
  departmentId?: string;
  specialization?: string;
  licenseNumber?: string;
}) {
  return prisma.doctorProfile.create({
    data: {
      userId: data.userId,
      departmentId: data.departmentId,
      specialization: data.specialization,
      licenseNumber: data.licenseNumber,
    },
    select: {
      id: true,
      userId: true,
      departmentId: true,
      specialization: true,
      licenseNumber: true,
      createdAt: true,
      updatedAt: true,

      user: {
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          role: true,
          status: true,
        },
      },

      department: {
        select: {
          id: true,
          name: true,
        },
      },
    },
  });
}

export async function findUserForDoctorCreation(userId: string) {
  return prisma.user.findUnique({
    where: {
      id: userId,
    },
    select: {
      id: true,
      role: true,
      doctorProfile: {
        select: {
          id: true,
        },
      },
    },
  });
}

export async function updateDoctorProfile(
  id: string,
  data: {
    departmentId?: string | null;
    specialization?: string | null;
    licenseNumber?: string | null;
  },
) {
  return prisma.doctorProfile.update({
    where: {
      id,
    },
    data,
    select: {
      id: true,
      userId: true,
      departmentId: true,
      specialization: true,
      licenseNumber: true,
      createdAt: true,
      updatedAt: true,

      user: {
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          role: true,
          status: true,
        },
      },

      department: {
        select: {
          id: true,
          name: true,
        },
      },
    },
  });
}

export async function updateDoctorUserStatus(
  doctorId: string,
  status: "PENDING" | "ACTIVE" | "SUSPENDED" | "REJECTED",
) {
  return prisma.$transaction(async (tx) => {
    const doctor = await tx.doctorProfile.findUnique({
      where: {
        id: doctorId,
      },
      select: {
        userId: true,
      },
    });

    if (!doctor) {
      throw new Error("DOCTOR_NOT_FOUND");
    }

    const user = await tx.user.findUnique({
      where: {
        id: doctor.userId,
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        status: true,
        approvedAt: true,
        updatedAt: true,
      },
    });

    if (!user) {
      throw new Error("DOCTOR_NOT_FOUND");
    }

    if (user.status === status) {
      return user;
    }

    return tx.user.update({
      where: {
        id: doctor.userId,
      },
      data: {
        status,
        sessionVersion: {
          increment: 1,
        },
        ...(status === "ACTIVE"
          ? { approvedAt: new Date() }
          : {}),
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        status: true,
        approvedAt: true,
        updatedAt: true,
      },
    });
  });
}

export async function findDoctorScheduleHistory(userId: string) {
  return prisma.schedule.findMany({
    where: {
      surgeonId: userId,
    },
    orderBy: [
      { scheduledDate: "desc" },
      { startTime: "desc" },
    ],
    select: {
      id: true,
      procedure: true,
      scheduledDate: true,
      startTime: true,
      endTime: true,
      status: true,
      priority: true,
      department: {
        select: {
          id: true,
          name: true,
        },
      },
      otRoom: {
        select: {
          id: true,
          name: true,
          code: true,
        },
      },
    },
  });
}