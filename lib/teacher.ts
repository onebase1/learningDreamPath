export const isTeacher = (userId?: string | null): boolean => {
  const teacherId = process.env.NEXT_PUBLIC_TEACHER_ID;
  return Boolean(userId && teacherId && userId === teacherId);
};
