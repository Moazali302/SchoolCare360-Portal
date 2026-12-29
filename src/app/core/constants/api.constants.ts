export const API = {
  AUTH: {
    REGISTER: '/auth/register',
    LOGIN: '/auth/AuthenticateUser',
    VERIFY_OTP: '/auth/VerifyLoginOtp',
    VERIFY_RESET_OTP: '/auth/VerifyPasswordResetOtp',
    RESEND_OTP: '/auth/ResendLoginOtp',
    FORGOT_PASSWORD: '/auth/RequestPasswordReset',
    RESET_PASSWORD: '/auth/ResetPassword',
    PROFILE: '/auth/GetAuthProfile',
    LOGOUT: '/auth/LogoutUser',
    REFRESH_TOKEN: '/auth/RefreshAuthToken',
    CHANGE_PASSWORD: '/auth/ChangePassword'
  },
  STUDENTS: {
    LIST: '/students/GetAllStudents',
    CREATE: '/students/CreateStudent',
    STATUS_OPTIONS: '/students/GetStudentStatusOptions',
    GET: (id: string) => `/students/GetStudent/${encodeURIComponent(id)}`,
    UPDATE: (id: string) => `/students/UpdateStudent/${encodeURIComponent(id)}`,
    DELETE: (id: string) => `/students/${id}`,
    RESTORE: (id: string) => `/students/restore/${id}`,
    FEE_HISTORY: (id: string) => `/students/${id}/fee-history`,
    ATTENDANCE: (id: string) => `/students/${id}/attendance`
  },
   TEACHERS: {
  LIST: '/teachers/GetAllTeachers',
  DETAIL: (id: number) => `/teachers/GetTeacherDetail/${id}`,
  CREATE: '/teachers/CreateTeacher',
  UPDATE: (id: number) => `/teachers/UpdateTeacher/${id}`,
  DELETE: (id: string) => `/teachers/DeleteTeacher/${id}`
},
  CLASSES: {
    LIST: '/classes/GetAllClasses',
    CREATE: '/classes/CreateClass',
    GET: (id: string) => `/classes/${id}`,
    UPDATE: (id: string) => `/classes/${id}`,
    DELETE: (id: string) => `/classes/${id}`,
    STUDENTS: (id: string) => `/classes/${id}/students`
  },
  FEES: {
    SUMMARY: '/fees/GetFeeSummary',
    LIST: '/fees/GetAllFees',
    ANALYTICS: '/fees/GetFeeAnalytics',
    PAYMENTS: (id: string) => `/fees/CreateFeePayment/${encodeURIComponent(id)}`,
    CANCEL_PAYMENT: (paymentId: string) => `/fees/CancelFeePayment/${encodeURIComponent(paymentId)}`,
    ACCOUNT: (id: string) => `/fees/GetFeeAccount/${encodeURIComponent(id)}`,
    CREATE_CHARGE: '/fees/CreateFeeCharge',
    DELETE_CHARGE: (chargeId: number) => `/fees/DeleteFeeCharge/${chargeId}`,
    UPDATE_STUDENT_CHARGE: (lineId: number) => `/fees/UpdateStudentCharge/${lineId}`,
    VOUCHER_PREVIEW: '/fees/GetVoucherPreview',
    GENERATE_VOUCHERS: '/fees/GenerateFeeVouchers',
    STUDENT: (id: string) => `/fees/student/${id}`,
    CHALLAN: (id: string) => `/fees/${id}/challan`,
    OVERDUE: '/fees/overdue'
  },
  ATTENDANCE: {
    MARK_STUDENT: '/attendance/CreateStudentAttendance',
    CLASS: (id: string) => `/attendance/GetStudentAttendanceByClass/${id}`,
    MONTHLY: (id: string) => `/attendance/GetMonthlyStudentAttendance/${id}`
  },
  STUDENT_ATTENDANCE: {
    REGISTERS: '/student-attendance/GetAttendanceRegisters',
    REGISTER: '/student-attendance/GetAttendanceRegister',
    SUBMITTED: '/student-attendance/GetSubmittedRegisters',
    SUBMIT: '/student-attendance/SubmitAttendanceRegister',
    UPDATE: '/student-attendance/UpdateAttendanceRegister'
  },
  TEACHER_DASHBOARD: '/teacher/GetTeacherDashboard',
  TEACHER_PROFILE: {
    GET: '/teacher/GetMyProfile',
    UPDATE_CONTACT: '/teacher/UpdateMyContact',
    VERIFY_EMAIL: '/teacher/VerifyMyEmail'
  },
  TEACHER_ATTENDANCE: {
    MINE: '/teacher-attendance/GetMyAttendance',
    MARK: '/teacher-attendance/MarkMyAttendance',
    DAY: '/teacher-attendance/GetTeacherAttendance',
    MONTHLY_REPORT: '/teacher-attendance/GetMonthlyTeacherReport',
    REVIEW: (id: number) => `/teacher-attendance/ReviewCheckIn/${id}`
  },
  SCHOOL_SETTINGS: {
    PROFILE: '/school-settings/GetSchoolProfile',
    UPDATE_PROFILE: '/school-settings/UpdateSchoolProfile',
    LOGO: '/school-settings/GetSchoolLogo',
    UPLOAD_LOGO: '/school-settings/UploadSchoolLogo',
    REMOVE_LOGO: '/school-settings/RemoveSchoolLogo',
    CAMPUS: '/school-settings/GetCampusLocation',
    UPDATE_CAMPUS: '/school-settings/UpdateCampusLocation',
    FEE_ACCOUNT: '/school-settings/GetFeeAccount',
    UPDATE_FEE_ACCOUNT: '/school-settings/UpdateFeeAccount',
    REMOVE_FEE_ACCOUNT: '/school-settings/RemoveFeeAccount'
  },
  SUPER_ADMIN_SETTINGS: {
    PROFILE: '/super-admin/settings/GetSuperAdminProfile',
    UPDATE_PROFILE: '/super-admin/settings/UpdateSuperAdminProfile',
    VERIFY_EMAIL: '/super-admin/settings/VerifySuperAdminEmail',
    PHOTO: '/super-admin/settings/GetSuperAdminPhoto',
    UPLOAD_PHOTO: '/super-admin/settings/UploadSuperAdminPhoto',
    REMOVE_PHOTO: '/super-admin/settings/RemoveSuperAdminPhoto'
  },
  STUDENT_PORTAL: {
    DASHBOARD: '/student-portal/GetMyDashboard',
    SCHEDULE: '/student-portal/GetMySchedule',
    DATE_SHEET: '/student-portal/GetMyDateSheet',
    RESULTS: '/student-portal/GetMyResults',
    ATTENDANCE: '/student-portal/GetMyAttendance',
    FEES: '/student-portal/GetMyFees',
    VOUCHER: '/student-portal/GetMyVoucher',
    PROFILE: '/student-portal/GetMyProfile',
    UPDATE_CONTACT: '/student-portal/UpdateMyContact'
  },
  STUDENT_LEAVES: {
    MINE: '/student-leaves/GetMyStudentLeaves',
    CREATE: '/student-leaves/CreateStudentLeave',
    LIST: '/student-leaves/GetAllStudentLeaves',
    APPROVE: (id: number) => `/student-leaves/ApproveStudentLeave/${id}`,
    REJECT: (id: number) => `/student-leaves/RejectStudentLeave/${id}`
  },
  STUDENT_PERFORMANCE: {
    MY_STUDENTS: '/student-performance/GetMyStudents',
    MY_SUMMARY: '/student-performance/GetMyStudentsSummary',
    RECORDS: '/student-performance/GetStudentRecords',
    RECORDS_SUMMARY: '/student-performance/GetStudentRecordsSummary',
    GET: (studentId: string) => `/student-performance/GetStudentPerformance/${encodeURIComponent(studentId)}`,
    SAVE_REMARK: (studentId: string) => `/student-performance/SaveStudentRemark/${encodeURIComponent(studentId)}`
  },
  EXAMS: {
    LIST: '/exams/GetAllExams',
    CREATE: '/exams/CreateExam',
    GET: (id: number) => `/exams/GetExam/${id}`,
    SUMMARY: (id: number) => `/exams/GetExamSummary/${id}`,
    PAPERS: (id: number) => `/exams/GetExamPapers/${id}`,
    UPDATE: (id: number) => `/exams/UpdateExam/${id}`,
    DELETE: (id: number) => `/exams/DeleteExam/${id}`,
    MY_PAPERS: '/exams/GetMyExamPapers',
    PAPER_TEACHERS: (paperId: number) => `/exams/GetPaperTeachers/${paperId}`,
    ASSIGN_TEACHER: (paperId: number) => `/exams/AssignPaperTeacher/${paperId}`,
    PAPER_MARKS: (paperId: number) => `/exams/GetPaperMarks/${paperId}`,
    SAVE_MARKS: (paperId: number) => `/exams/SavePaperMarks/${paperId}`,
    APPROVE_RESULT: (paperId: number) => `/exams/ApprovePaperResult/${paperId}`,
    RETURN_RESULT: (paperId: number) => `/exams/ReturnPaperResult/${paperId}`
  },
  RESULTS: {
    CLASS: (id: string) => `/results/GetResultsByClass/${id}`,
    CREATE: '/results/CreateResult',
    STUDENT: (id: string) => `/results/GetStudentResults/${id}`,
    PDF: (id: string) => `/results/GetStudentResultPdf/${id}`,
    LOCK: (id: string) => `/results/LockExamResults/${id}`,
    UNLOCK: (id: string) => `/results/UnlockExamResults/${id}`
  },
  SCHEDULES: {
    LIST: '/schedules',
    CREATE: '/schedules',
    GET: (id: string) => `/schedules/${encodeURIComponent(id)}`,
    UPDATE: (id: string) => `/schedules/${encodeURIComponent(id)}`
  },
  COMPLAINTS: {
    LIST: '/complaints/GetAllAdminComplaints',
    CREATE: '/complaints/CreateAdminComplaint',
    GET: (id: string) => `/complaints/GetAdminComplaint/${id}`,
    UPDATE_RECEIVED: (id: string) =>
      `/complaints/UpdateReceivedComplaint/${encodeURIComponent(id)}`,
    MINE: '/complaints/GetMyComplaints',
    CREATE_MINE: '/complaints/CreateMyComplaint',
    GET_MINE: (id: string) => `/complaints/GetMyComplaint/${encodeURIComponent(id)}`,
    REPLY: (id: string) => `/complaints/ReplyToMyComplaint/${encodeURIComponent(id)}`,
    WITHDRAW: (id: string) => `/complaints/WithdrawMyComplaint/${encodeURIComponent(id)}`,
    MESSAGES: (id: string) => `/complaints/GetComplaintMessages/${encodeURIComponent(id)}`
  },
  LEAVES: {
    LIST: '/leaves/GetAllLeaveRequests',
    CREATE: '/leaves/CreateLeaveRequest',
    SUMMARY: '/leaves/GetLeaveSummary',
    APPROVE: (id: number) => `/leaves/ApproveLeaveRequest/${id}`,
    REJECT: (id: number) => `/leaves/RejectLeaveRequest/${id}`,
    MY: '/leaves/GetMyLeaveRequests'
  },
  ANNOUNCEMENTS: {
    LIST: '/announcements/GetSchoolAnnouncements',
    CREATE: '/school/announcements/CreateSchoolAnnouncement',
    UPDATE: (id: string) => `/announcements/${id}`,
    DELETE: (id: string) => `/announcements/${id}`
  },
  SCHOOL: {
    ANNOUNCEMENTS: '/school/announcements/GetAllSchoolAnnouncements',
    CREATE_ANNOUNCEMENT: '/school/announcements/CreateSchoolAnnouncement',
    ANNOUNCEMENT_OPTIONS: '/school/announcements/GetSchoolAnnouncementOptions',
    RECEIVED_ANNOUNCEMENTS: '/school/announcements/GetReceivedAnnouncements',
    MY_CLASS_ANNOUNCEMENTS: '/school/announcements/GetMyClassAnnouncements',
    MY_ANNOUNCEMENT_CLASSES: '/school/announcements/GetMyAnnouncementClasses',
    CREATE_CLASS_ANNOUNCEMENT: '/school/announcements/CreateClassAnnouncement',
  },
  ADMIN: {
    DASHBOARD: '/admin/GetAdminDashboard',
    TEACHERS: '/admin/teachers',
    TEACHER: (id: string) => `/admin/teachers/${id}`,
  },
  SUPER_ADMIN: {
    DASHBOARD: '/SuperAdmin/GetSuperAdminDashboardData',
    CREATE_SCHOOL: '/schools/CreateSuperAdminSchool',
    LIST_SCHOOLS: '/schools/GetAllSuperAdminSchools',
    SCHOOLS: '/SuperAdmin/GetAllSchools',
    SCHOOL_OPTIONS: '/schools/GetSuperAdminSchoolStatuses',
    SCHOOL_DETAIL: (id: string) => `/schools/GetSuperAdminSchoolDetail?id=${encodeURIComponent(id)}`,
    SCHOOL_FOR_EDIT: (id: string) => `/schools/GetSuperAdminSchoolForEdit?id=${encodeURIComponent(id)}`,
    SCHOOL: (id: string) => `/schools/UpdateSuperAdminSchool/${encodeURIComponent(id)}`,
    DELETE_SCHOOL: (id: string) => `/schools/DeleteSuperAdminSchool/${encodeURIComponent(id)}`,
    BLOCK: (id: string) => `/SuperAdmin/BlockSuperAdminSchool/${encodeURIComponent(id)}`,
    UNBLOCK: (id: string) => `/SuperAdmin/UnblockSuperAdminSchool/${encodeURIComponent(id)}`,
    REVENUE: '/SuperAdmin/finance/summary',
    REVENUE_ANALYTICS: '/SuperAdmin/GetSuperAdminRevenueAnalytics',
    AUDIT_LOGS: '/SuperAdmin/GetSuperAdminAuditLogs',
    SUBSCRIPTIONS: '/super-admin/subscriptions',
    ANALYTICS: '/SuperAdmin/GetSuperAdminAnalyticsDashboard',
    ANNOUNCEMENTS: '/super-admin/announcements/GetAllSuperAdminAnnouncements',
    CREATE_ANNOUNCEMENT: '/super-admin/announcements/CreateSuperAdminAnnouncement',
    ANNOUNCEMENT_AUDIENCES: '/super-admin/announcements/GetSuperAdminAnnouncementAudiences',
    ANNOUNCEMENT: (id: string) =>
      `/super-admin/announcements/GetSuperAdminAnnouncement/${encodeURIComponent(id)}`,
    COMPLAINTS: '/SuperAdmin/GetAllSuperAdminComplaints',
    COMPLAINT: (id: string) => `/SuperAdmin/GetSuperAdminComplaint/${encodeURIComponent(id)}`,
    UPDATE_COMPLAINT: (id: string) =>
      `/SuperAdmin/UpdateSuperAdminComplaint/${encodeURIComponent(id)}`,
    ASSIGN_PACKAGE: (id: string) =>
      `/SuperAdmin/UpdateSuperAdminSchoolPackage/${encodeURIComponent(id)}`,
    GET_ALL_PACKAGES: '/SuperAdmin/GetAllPackages',
    UPDATE_PACKAGE: '/SuperAdmin/UpdateSuperAdminSchoolPackage',
    DEMO_REQUESTS: '/demo-requests/GetAllDemoRequests',
    DEMO_REQUEST_STATUS: (id: string) =>
      `/demo-requests/UpdateDemoRequestStatus/${encodeURIComponent(id)}`,
    CONTACT_MESSAGES: '/contact-messages/GetAllContactMessages',
    CONTACT_MESSAGE_STATUS: (id: number) =>
      `/contact-messages/UpdateContactMessageStatus/${id}`,
    WEBSITE_REVIEWS: '/website-reviews/GetAllWebsiteReviews',
    WEBSITE_REVIEW_STATUS: (id: number) => `/website-reviews/UpdateWebsiteReviewStatus/${id}`,
    DELETE_WEBSITE_REVIEW: (id: number) => `/website-reviews/DeleteWebsiteReview/${id}`,
  }
};