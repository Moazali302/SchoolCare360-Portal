import { Role } from '@core/constants/roles.constants';
import {SidebarConfig} from '@core/models/sidbar-menu.model';

/**
 * Single source of truth for every role's sidebar.
 * Add a new role by adding a new key here — SidebarComponent needs no changes.
 */
export const SIDEBAR_MENUS: Record<Role, SidebarConfig> = {
  [Role.SUPER_ADMIN]: {
    basePath: '/super-admin',
    roleLabel: 'Super Admin',
    items: [
      { label: 'Dashboard', icon: '/svg/sidnav-dashboard.svg', route: 'dashboard' },
      { label: 'Schools', icon: '/svg/school.svg', route: 'schools' },
      { label: 'Subscriptions', icon: '/svg/subscription.svg', route: 'subscriptions' },
      // {label: 'Users', icon:'/svg/users.svg', route:'users' },
      { label: 'Announcements', icon: '/svg/announcement.svg', route: 'announcements' },
      { label: 'Complaints', icon: '/svg/complaint.svg', route: 'complaints' },
      { label: 'Analytics', icon: '/svg/analytics.svg', route: 'analytics' },
      {
        label: 'Website',
        icon: '/svg/world.svg',
        children: [
          { label: 'Request Demo', icon: '/svg/demo.svg', route: 'demo-requests' },
          { label: 'Contact Us', icon: '/svg/mail.svg', route: 'contact-messages' },
          { label: 'Reviews', icon: '/svg/star.svg', route: 'reviews' },
        ],
      },
      { label: 'Setting', icon: '/svg/setting.svg', route: 'settings' },
    ],
    footerAction: { label: 'Add New School', icon: '/svg/add.svg', route: 'schools/add' },
  },

  [Role.ADMIN]: {
    basePath: '/admin',
    roleLabel: 'Admin',
    items: [
      { label: 'Dashboard', icon: '/svg/sidnav-dashboard.svg', route: 'dashboard' },
      // { label: 'Schools', icon: '/svg/school.svg', route: 'schools' },
      {
        label: 'People',
        icon: '/svg/users.svg',
        children: [
          { label: 'Students', icon: '/svg/students.svg', route: 'students' },
          { label: 'Teachers', icon: '/svg/teacher.svg', route: 'teachers' },
          { label: 'New Admissions', icon: '/svg/user-plus.svg', route: 'admissions', feature: 'admissions' },
          { label: 'Family Accounts', icon: '/svg/users.svg', route: 'families', feature: 'families' },
        ],
      },
      {
        label: 'Academics',
        icon: '/svg/class-schedule.svg',
        children: [
          { label: 'Attendance', icon: '/svg/attendence.svg', route: 'attendance' },
          { label: 'Schedules', icon: '/svg/class-schedule.svg', route: 'schedule' },
          { label: 'Substitutions', icon: '/svg/calendar-plus.svg', route: 'substitutions', feature: 'substitutions' },
        ],
      },
      {
        label: 'Examinations',
        icon: '/svg/exams.svg',
        children: [
          { label: 'Exams', icon: '/svg/exams.svg', route: 'exams' },
          { label: 'Seating & Duties', icon: '/svg/clipboard-list.svg', route: 'exam-seating/plan', feature: 'exam_seating' },
          { label: 'Exam Rooms', icon: '/svg/school.svg', route: 'exam-seating/rooms', feature: 'exam_seating' },
          { label: 'Board Registration', icon: '/svg/building-bank.svg', route: 'board-registration', feature: 'board_registration' },
        ],
      },
      {
        label: 'Accounts',
        icon: '/svg/cash.svg',
        children: [
          { label: 'Fees', icon: '/svg/fees.svg', route: 'fees' },
          { label: 'Staff & Salaries', icon: '/svg/teacher.svg', route: 'staff' },
          { label: 'Payroll', icon: '/svg/cash.svg', route: 'payroll' },
          { label: 'Expenses', icon: '/svg/trend-down.svg', route: 'expenses' },
          { label: 'Ledger', icon: '/svg/clipboard-list.svg', route: 'ledger' },
          { label: 'Account Settings', icon: '/svg/setting.svg', route: 'account-settings' },
        ],
      },
      {
        label: 'Certificates & Cards',
        feature: 'documents',
        icon: '/svg/file-text.svg',
        children: [
          { label: 'Leaving Certificate', icon: '/svg/file-text.svg', route: 'documents/leaving' },
          { label: 'Character Certificate', icon: '/svg/star.svg', route: 'documents/character' },
          { label: 'Admit Cards', icon: '/svg/clipboard-list.svg', route: 'documents/admit-cards' },
          { label: 'Result Cards', icon: '/svg/chart-bar.svg', route: 'documents/result-cards' },
        ],
      },
      { label: 'Analytics', icon: '/svg/analytics.svg', route: 'analytics', feature: 'analytics' },
      {
        label: 'Communication',
        icon: '/svg/announcement.svg',
        children: [
          { label: 'Announcements', icon: '/svg/announcement.svg', route: 'announcements' },
          { label: 'Complaints', icon: '/svg/complaint.svg', route: 'complaints' },
        ],
      },
      { label: 'Setting', icon: '/svg/setting.svg', route: 'settings' },
    ],
  },

  [Role.TEACHER]: {
    basePath: '/teacher',
    roleLabel: 'Teacher',
    items: [
      { label: 'Dashboard', icon: '/svg/sidnav-dashboard.svg', route: 'dashboard' },
      { label: 'Students', icon: '/svg/students.svg', route: 'students' },
      { label: 'Classes', icon: '/svg/class-schedule.svg', route: 'classes' },
      { label: 'Attendance', icon: '/svg/attendence.svg', route: 'attendance' },
      { label: 'Exams', icon: '/svg/exams.svg', route: 'exams' },
      {
        label: 'My Work',
        icon: '/svg/calendar-plus.svg',
        children: [
          { label: 'My Salary', icon: '/svg/cash.svg', route: 'salary' },
          { label: 'My Duties', icon: '/svg/calendar-plus.svg', route: 'duties', feature: 'substitutions' },
          { label: 'Leaves', icon: '/svg/calendar.svg', route: 'leaves', feature: 'leaves' },
        ],
      },
      {
        label: 'Communication',
        icon: '/svg/announcement.svg',
        children: [
          { label: 'Announcements', icon: '/svg/announcement.svg', route: 'announcements' },
          { label: 'Complaints', icon: '/svg/complaint.svg', route: 'complaints', feature: 'complaints' },
        ],
      },
      { label: 'Settings', icon: '/svg/setting.svg', route: 'settings' },
    ],
    footerAction: {
      label: 'Mark My Attendance',
      icon: '/svg/attendence.svg',
      route: 'attendance',
      queryParams: { tab: 'mine' },
      feature: 'teacher_check_in',
    },
  },

  // NOTE: app.routes.ts currently mounts the student portal at path 'parent'
  // (data: { role: 'student' } but path: 'parent'). basePath below matches
  // that existing route so links don't 404 — rename together in both places
  // if that was unintentional.
  [Role.STUDENT]: {
    basePath: '/parent',
    roleLabel: 'Student',
    items: [
      { label: 'Dashboard', icon: '/svg/sidnav-dashboard.svg', route: 'dashboard' },
      { label: 'Schedule', icon: '/svg/calendar.svg', route: 'schedule' },
      { label: 'Exams', icon: '/svg/exams.svg', route: 'exams' },
      { label: 'Attendance', icon: '/svg/attendence.svg', route: 'attendance' },
      { label: 'Fees', icon: '/svg/fees.svg', route: 'fees' },
      { label: 'Announcements', icon: '/svg/announcement.svg', route: 'announcements' },
      { label: 'Complaints', icon: '/svg/complaint.svg', route: 'complaints' },
      { label: 'Settings', icon: '/svg/setting.svg', route: 'settings' },
    ],
    footerAction: { label: 'Download Voucher', route: 'fees/voucher' },
  },
};
