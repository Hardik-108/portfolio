export const profile = {
  email: 'hardikraghuvanshi08@gmail.com',
  discord: '@hardythedaddy',
  x: '@hardythedaddy',
  yearsEditing: 2,
  projectsDelivered: 20,
  clientsServed: 10,
  specialties: ['Real Estate', 'Gaming', 'Education', 'YouTube Videos', 'Shorts & Reels'],
}

const subject = 'Project Enquiry — Video Editing & Content Consulting'
const body = 'Hi Hardik,\r\n\r\nProject details:\r\n\r\nBudget:\r\nDeadline:\r\nReference links:\r\n'
export const mail =
  'mailto:' +
  profile.email +
  '?subject=' +
  encodeURIComponent(subject) +
  '&body=' +
  encodeURIComponent(body)
