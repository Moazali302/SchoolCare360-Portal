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
    CHANGE_PASSWORD: '/auth/ChangePassword',
    SWITCH_CHILD: (studentId: string) => `/auth/SwitchChild/${encodeURIComponent(studentId)}`
  },
  STUDENTS: {
    LIST: '/students/GetAllStudents',
    CREATE: '/students/CreateStudent',
    STATUS_OPTIONS: '/students/GetStudentStatusOptions',
    GET: (id: string) => `/students/GetStudent/${encodeURIComponent(id)}`,
    UPDATE: (id: string) => `/students/UpdateStudent/${encodeURIComponent(id)}`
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
    CREATE: '/classes/CreateClass'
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
    GENERATE_VOUCHERS: '/fees/GenerateFeeVouchers'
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
    FAMILY: '/student-portal/GetMyFamily',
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
  FAMILIES: {
    LIST: '/families/GetAllFamilies',
    SUGGESTIONS: '/families/GetFamilySuggestions',
    GET: (id: number) => `/families/GetFamily/${id}`,
    CREATE: '/families/CreateFamily',
    UPDATE: (id: number) => `/families/UpdateFamily/${id}`,
    DELETE: (id: number) => `/families/DeleteFamily/${id}`,
    PAYMENT: (id: number) => `/families/CreateFamilyPayment/${id}`
  },
  ACCOUNT_SETTINGS: {
    GET: '/account-settings/GetAccountSettings',
    UPDATE_RULES: '/account-settings/UpdatePayrollRules',
    UPDATE_OPENING_BALANCE: '/account-settings/UpdateOpeningBalance',
    CLOSE: '/account-settings/CloseAccounts',
    HOLIDAYS: '/account-settings/GetHolidays',
    CREATE_HOLIDAY: '/account-settings/CreateHoliday',
    DELETE_HOLIDAY: (id: number) => `/account-settings/DeleteHoliday/${id}`
  },
  STAFF: {
    LIST: '/staff/GetAllStaff',
    GET: (id: number) => `/staff/GetStaff/${id}`,
    CREATE: '/staff/CreateStaff',
    UPDATE: (id: number) => `/staff/UpdateStaff/${id}`
  },
  STAFF_ATTENDANCE: {
    DAY: '/staff-attendance/GetStaffDay',
    MONTH: (staffId: number) => `/staff-attendance/GetStaffMonth/${staffId}`,
    MARK: '/staff-attendance/MarkStaff'
  },
  PAYROLL: {
    LIST: '/payroll/GetPayrolls',
    GET: '/payroll/GetPayroll',
    GENERATE: '/payroll/GeneratePayroll',
    RECALCULATE: '/payroll/RecalculatePayroll',
    APPROVE: '/payroll/ApprovePayroll',
    REOPEN: '/payroll/ReopenPayroll',
    UPDATE_PAYSLIP: (id: number) => `/payroll/UpdatePayslip/${id}`,
    PAY: '/payroll/PaySalaries',
    CANCEL_PAYMENT: (id: number) => `/payroll/CancelSalaryPayment/${id}`,
    SLIP: (id: number) => `/payroll/GetSalarySlip/${id}`,
    EMAIL_SLIP: (id: number) => `/payroll/EmailSalarySlip/${id}`,
    MINE: '/payroll/GetMySalaries',
    STAFF_ACCOUNT: (staffId: number) => `/payroll/GetStaffAccount/${staffId}`,
    CREATE_ADVANCE: (staffId: number) => `/payroll/CreateAdvance/${staffId}`,
    CANCEL_ADVANCE: (id: number) => `/payroll/CancelAdvance/${id}`
  },
  EXPENSES: {
    LIST: '/expenses/GetExpenses',
    CATEGORIES: '/expenses/GetExpenseCategories',
    CREATE: '/expenses/CreateExpense',
    CANCEL: (id: number) => `/expenses/CancelExpense/${id}`,
    UPLOAD_BILL: (id: number) => `/expenses/UploadExpenseBill/${id}`,
    BILL: (id: number) => `/expenses/GetExpenseBill/${id}`,
    RECURRING: '/expenses/GetRecurringExpenses',
    CREATE_RECURRING: '/expenses/CreateRecurringExpense',
    UPDATE_RECURRING: (id: number) => `/expenses/UpdateRecurringExpense/${id}`,
    DELETE_RECURRING: (id: number) => `/expenses/DeleteRecurringExpense/${id}`
  },
  LEDGER: {
    GET: '/ledger/GetLedger',
    SUMMARY: '/ledger/GetFinanceSummary'
  },
  ADMISSIONS: {
    LIST: '/admissions/GetAllInquiries',
    SUMMARY: '/admissions/GetInquirySummary',
    GET: (id: number) => `/admissions/GetInquiry/${id}`,
    CREATE: '/admissions/CreateInquiry',
    UPDATE: (id: number) => `/admissions/UpdateInquiry/${id}`,
    DELETE: (id: number) => `/admissions/DeleteInquiry/${id}`,
    ADD_FOLLOW_UP: (id: number) => `/admissions/AddFollowUp/${id}`,
    LINK_STUDENT: (id: number) => `/admissions/LinkAdmittedStudent/${id}`
  },
  SUBSTITUTIONS: {
    DAY: '/substitutions/GetSubstitutionDay',
    FREE_TEACHERS: '/substitutions/GetFreeTeachers',
    ASSIGN: '/substitutions/AssignSubstitute',
    AUTO_ASSIGN: '/substitutions/AutoAssignSubstitutes',
    REMOVE: (id: number) => `/substitutions/RemoveSubstitute/${id}`,
    MINE: '/substitutions/GetMySubstitutions'
  },
  EXAM_SEATING: {
    ROOMS: '/exam-seating/GetExamRooms',
    CREATE_ROOM: '/exam-seating/CreateExamRoom',
    UPDATE_ROOM: (id: number) => `/exam-seating/UpdateExamRoom/${id}`,
    DELETE_ROOM: (id: number) => `/exam-seating/DeleteExamRoom/${id}`,
    PLAN: (examId: number) => `/exam-seating/GetSeatingPlan/${examId}`,
    GENERATE: (examId: number) => `/exam-seating/GenerateSeatingPlan/${examId}`,
    DELETE_PLAN: (examId: number) => `/exam-seating/DeleteSeatingPlan/${examId}`,
    CHART: (examId: number) => `/exam-seating/GetRoomChart/${examId}`,
    DUTY_TEACHERS: (examId: number) => `/exam-seating/GetDutyTeachers/${examId}`,
    SET_DUTY: (examId: number) => `/exam-seating/SetRoomDuty/${examId}`,
    MY_DUTIES: '/exam-seating/GetMyExamDuties'
  },
  DOCUMENTS: {
    CERTIFICATES: '/documents/GetAllCertificates',
    CERTIFICATE: (id: number) => `/documents/GetCertificate/${id}`,
    ISSUE: '/documents/IssueCertificate',
    CANCEL: (id: number) => `/documents/CancelCertificate/${id}`,
    STUDENT_DUES: (studentId: string) => `/documents/GetStudentDues/${encodeURIComponent(studentId)}`,
    ADMIT_CARDS: (examId: number) => `/documents/GetAdmitCards/${examId}`,
    RESULT_CARDS: (examId: number) => `/documents/GetResultCards/${examId}`
  },
  BOARD_REGISTRATION: {
    CLASS: (classId: string) => `/board-registration/GetBoardClass/${encodeURIComponent(classId)}`,
    SAVE: (studentId: string) => `/board-registration/SaveBoardDetails/${encodeURIComponent(studentId)}`,
    PHOTO: (studentId: string) => `/board-registration/GetStudentPhoto/${encodeURIComponent(studentId)}`,
    UPLOAD_PHOTO: (studentId: string) => `/board-registration/UploadStudentPhoto/${encodeURIComponent(studentId)}`,
    REMOVE_PHOTO: (studentId: string) => `/board-registration/RemoveStudentPhoto/${encodeURIComponent(studentId)}`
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
  PLAN: '/plans/GetMyPlan',
  NOTIFICATIONS: {
    MINE: '/notifications/GetMyNotifications',
    UNREAD_COUNT: '/notifications/GetUnreadCount',
    MARK_READ: (id: number) => `/notifications/MarkNotificationRead/${id}`,
    MARK_ALL_READ: '/notifications/MarkAllNotificationsRead'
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
    CREATE: '/school/announcements/CreateSchoolAnnouncement'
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