export const FORMS = [
  {
    key: 'employees',
    label: 'Employees',
    fields: ['name', 'email', 'salary', 'ssn', 'department'],
  },
  {
    key: 'invoices',
    label: 'Invoices',
    fields: ['number', 'customer', 'amount', 'status', 'internalNotes'],
  },
  {
    key: 'permissions',
    label: 'Permission management',
    fields: [
      'role',
      'form',
      'canView',
      'canCreate',
      'canEdit',
      'canDelete',
      'allowedFields',
      'hiddenFields',
    ],
  },
];

export const ROLES = [
  { name: 'admin', description: 'Full access, manages permissions' },
  { name: 'hr', description: 'Maintains employee records, no access to invoices' },
  { name: 'finance', description: 'Maintains invoices and employee salaries' },
  { name: 'viewer', description: 'Read-only access with sensitive fields hidden' },
];

interface PermissionSeed {
  role: string;
  form: string;
  canView?: boolean;
  canCreate?: boolean;
  canEdit?: boolean;
  canDelete?: boolean;
  allowedFields: string[] | null;
  hiddenFields: string[];
}

const full = { canView: true, canCreate: true, canEdit: true, canDelete: true };

export const PERMISSIONS: PermissionSeed[] = [
  { role: 'admin', form: 'employees', ...full, allowedFields: null, hiddenFields: [] },
  { role: 'admin', form: 'invoices', ...full, allowedFields: null, hiddenFields: [] },
  { role: 'admin', form: 'permissions', ...full, allowedFields: null, hiddenFields: [] },

  // HR sees everything but cannot touch salary.
  {
    role: 'hr',
    form: 'employees',
    canView: true,
    canCreate: true,
    canEdit: true,
    allowedFields: ['name', 'email', 'ssn', 'department'],
    hiddenFields: [],
  },

  // Finance edits salary only and never sees SSNs.
  {
    role: 'finance',
    form: 'employees',
    canView: true,
    canEdit: true,
    allowedFields: ['salary'],
    hiddenFields: ['ssn'],
  },
  {
    role: 'finance',
    form: 'invoices',
    canView: true,
    canCreate: true,
    canEdit: true,
    allowedFields: null,
    hiddenFields: [],
  },

  { role: 'viewer', form: 'employees', canView: true, allowedFields: [], hiddenFields: ['salary', 'ssn'] },
  { role: 'viewer', form: 'invoices', canView: true, allowedFields: [], hiddenFields: ['internalNotes'] },
];

export const DEMO_USERS = [
  { username: 'admin', role: 'admin', passwordEnv: 'SEED_ADMIN_PASSWORD' },
  { username: 'hr', role: 'hr', passwordEnv: 'SEED_HR_PASSWORD' },
  { username: 'finance', role: 'finance', passwordEnv: 'SEED_FINANCE_PASSWORD' },
  { username: 'viewer', role: 'viewer', passwordEnv: 'SEED_VIEWER_PASSWORD' },
];

// The SSNs are made-up values from the 900 range, which is never issued.
export const DEMO_EMPLOYEES = [
  { name: 'Alice Moreno', email: 'alice.moreno@example.com', salary: 98000, ssn: '900-00-0001', department: 'Engineering' },
  { name: 'Bob Keller', email: 'bob.keller@example.com', salary: 64000, ssn: '900-00-0002', department: 'Support' },
  { name: 'Carla Singh', email: 'carla.singh@example.com', salary: 82000, ssn: '900-00-0003', department: 'Finance' },
];

export const DEMO_INVOICES = [
  { number: 'INV-2024-0001', customer: 'Contoso Ltd', amount: 12500, status: 'paid' as const, internalNotes: 'Paid early, offer renewal discount' },
  { number: 'INV-2024-0002', customer: 'Fabrikam Inc', amount: 4300.5, status: 'sent' as const, internalNotes: 'Second reminder due next week' },
  { number: 'INV-2024-0003', customer: 'Northwind Traders', amount: 780, status: 'draft' as const, internalNotes: null },
];
