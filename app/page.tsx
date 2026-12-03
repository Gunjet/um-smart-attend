import { Suspense } from "react";
import { AdminApp } from "./_components/admin/admin-app";
import { StudentApp, TeacherApp } from "./_components/attendance-app";
import { LoginScreen } from "./_components/login-screen";
import { listUsersForAdmin } from "./_server/admin/users";
import { getCurrentUser } from "./_server/auth/dal";
import { hasPasskey } from "./_server/auth/webauthn";
import { closeStaleSessions } from "./_server/attendance/sessions";
import {
  getStudentLeaveRequests,
  getTeacherLeaveRequests,
  getUlaanbaatarToday,
} from "./_server/leave/queries";
import { getAdvisorOverview } from "./_server/courses/advisor";
import { getPosts } from "./_server/posts/queries";
import { getCampusSites } from "./_server/settings/campus";
import {
  getStudentClassGroup,
  getStudentCourses,
  getStudentToday,
  getTimetable,
  getTeacherCourses,
  getTeacherReportRecords,
  listCoursesForAdmin,
} from "./_server/courses/queries";

export default function Home() {
  return (
    // Session-ийг request бүрт уншдаг тул Suspense дотор байна.
    <Suspense fallback={<div className="min-h-screen bg-surface" />}>
      <AuthGate />
    </Suspense>
  );
}

async function AuthGate() {
  const user = await getCurrentUser();
  if (!user) return <LoginScreen />;

  if (user.role === "admin") {
    const [users, courses, sites, posts] = await Promise.all([
      listUsersForAdmin(),
      listCoursesForAdmin(),
      getCampusSites(),
      getPosts(user),
    ]);
    return (
      <AdminApp
        user={user}
        users={users}
        courses={courses}
        sites={sites}
        posts={posts}
      />
    );
  }

  // Багш хаахаа мартсан (цаг нь өнгөрсөн) ирцийг автоматаар хаана.
  await closeStaleSessions();

  if (user.role === "teacher") {
    const [courses, records, leaveRequests, posts, advisor, timetable] =
      await Promise.all([
        getTeacherCourses(user.id),
        getTeacherReportRecords(user.id),
        getTeacherLeaveRequests(user.id),
        getPosts(user),
        getAdvisorOverview(user.id),
        getTimetable(user.id),
      ]);
    return (
      <TeacherApp
        user={user}
        courses={courses}
        records={records}
        leaveRequests={leaveRequests}
        posts={posts}
        advisor={advisor}
        timetable={timetable}
      />
    );
  }

  const [
    courses,
    sites,
    passkeyRegistered,
    leaveRequests,
    today,
    todayAttendance,
    timetable,
    classGroup,
    posts,
  ] = await Promise.all([
    getStudentCourses(user.id),
    getCampusSites(),
    hasPasskey(user.id),
    getStudentLeaveRequests(user.id),
    getUlaanbaatarToday(),
    getStudentToday(user.id),
    getTimetable(),
    getStudentClassGroup(user.id),
    getPosts(user),
  ]);
  return (
    <StudentApp
      user={user}
      courses={courses}
      locationRequired={sites.length > 0}
      passkeyRegistered={passkeyRegistered}
      leaveRequests={leaveRequests}
      today={today}
      todayAttendance={todayAttendance}
      timetable={timetable}
      classGroup={classGroup}
      posts={posts}
    />
  );
}
