/** Recent transfer recipients — mock until a contacts/recipients API exists. */
export interface MockContact {
  id: string;
  name: string;
  phone: string;
  /** Avatar background (initials on top). */
  color: string;
}

export const mockContacts: MockContact[] = [
  { id: 'c1', name: 'אבא', phone: '050-1234567', color: '#0ea5e9' },
  { id: 'c2', name: 'אמא', phone: '052-7654321', color: '#ec4899' },
  { id: 'c3', name: 'נועה לוי', phone: '054-3322110', color: '#22c55e' },
  { id: 'c4', name: 'דניאל כהן', phone: '053-9988776', color: '#f59e0b' },
  { id: 'c5', name: 'יוסי אברהם', phone: '058-1122334', color: '#635bff' },
];
