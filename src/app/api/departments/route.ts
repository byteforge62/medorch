import { authorizeApiPermission } from "@/server/api/auth";
import { getRequestId } from "@/server/api/request-id";
import { apiError, apiSuccess } from "@/server/api/response";
import { readJsonBody } from "@/server/api/validation";
import { createNewDepartment, getDepartments } from "@/server/services/department.service";
import { getDoctorDepartmentId } from "@/server/services/doctor.service";
import { createDepartmentSchema } from "@/server/validation/department.validation";

export async function GET(request: Request) {
  const requestId = getRequestId(request);

  try {
    const { session, response } = await authorizeApiPermission("departments:read",requestId);
    if (!session) {
      return response;
    }

    if (session.user.role === "DOCTOR") {
      const departmentId = await getDoctorDepartmentId(session.user.id);

      if (!departmentId) {
        return apiSuccess([], 200);
      }

      const departments = await getDepartments(departmentId);
      return apiSuccess(departments, 200);
    }

    const departments = await getDepartments();
    return apiSuccess(departments, 200);
  } catch (error) {
    console.error(`[${requestId}] GET /api/departments error:`,error,);
    return apiError("Failed to fetch departments.",500,undefined,requestId)}
}

export async function POST(request: Request){
  const requestId = getRequestId(request);

  try{
   const {session,response} = await authorizeApiPermission("departments:manage",requestId);
   if(!session){
    return response;
   }
   const bodyResult = await readJsonBody(request);
   if (!bodyResult.success) {
     return apiError("Invalid JSON request body.",400,undefined,requestId);
   }
   const validation = createDepartmentSchema.safeParse(bodyResult.data);
   if(!validation.success){
     return apiError("Invalid department data.",400,validation.error.flatten(),requestId);
   }

   const department = await createNewDepartment(validation.data,session.user.id);
   return apiSuccess(department,200);
  }catch(error){
   console.error(`[${requestId}] POST /api/departments error:`,error);
   if(error && typeof error === "object" && "code" in error && error.code === "P2002"){
    return apiError("A department with this name already exists.",409,undefined,requestId);
   }
   return apiError("Failed to create department.",500,undefined,requestId);
  }
}