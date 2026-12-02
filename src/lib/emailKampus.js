// Ganti dengan domain email kampusmu
export const DOMAIN_KAMPUS = ['uisi.ac.id', 'student.uisi.ac.id']

export function isEmailKampus(email) {
  const domain = email.trim().toLowerCase().split('@')[1]
  return DOMAIN_KAMPUS.includes(domain)
}