export type Role = "ADMIN" | "CUSTOMER" | "DOCTOR" | "MANAGER";
export type User = { userId:number; email:string; role:Role; active:boolean; mustChangePassword:boolean; failedLoginAttempts:number; lockedUntil:string|null; createdAt:string; updatedAt:string };
export type Page = { content:User[]; totalElements:number; totalPages:number; last:boolean };
export type Staff = { userId:number; doctorId:number|null; message:string };