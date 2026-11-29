// All website copy lives here (taken from the original BEFAST site). Edit text in this file only.

export const siteInfo = {
  name: "BEFAST Healthcare",
  tagline: "Shaping Affordable, Accessible & Innovative Healthcare",
  phone: "+91 9353398979",
  email: "bfasthealthcare@gmail.com",
  whatsapp: "919353398979",
  address: "Rashi Nilaya, Chikkasandra, Jalahalli West, Bengaluru, Karnataka 560057, India",
  hours: "Mon–Sat: 9:00 AM – 7:00 PM",
  mapUrl:
    "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d1943.5!2d77.5067539!3d13.0657557!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3bae230033026447%3A0x268bd4d4851a0b76!2sBEFAST%20health%20care!5e0!3m2!1sen!2sin!4v1701686400000!5m2!1sen!2sin",
};

export const heroContent = {
  title: "BEFAST Healthcare Consultancy Services",
  subtitle: "Shaping Affordable, Accessible & Innovative Healthcare",
  description:
    "BEFAST Healthcare Consultancy is a visionary organization committed to solving the complex, real-world challenges in healthcare. Through strategic consulting, skill enhancement, and operational support, we empower healthcare systems to deliver quality, accessible, and future-ready services.",
};

export const aboutContent = {
  overview:
    "We are a forward-thinking healthcare consultancy dedicated to transforming the healthcare landscape. Our team of experts combines deep industry knowledge with innovative solutions to address the most pressing challenges in modern healthcare delivery.",
  vision:
    "To be a catalyst in building a resilient, equitable, and innovative healthcare ecosystem that serves every segment of society with dignity and excellence.",
  mission: [
    "Deliver expert consulting to improve clinical and operational outcomes",
    "Build capacity through training and skill development for healthcare professionals",
    "Drive digital transformation in healthcare delivery",
    "Champion community-focused, preventive care models",
    "Support policy development and compliance management",
    "Foster innovation through research and pilot programs",
  ],
  services: [
    "Strategic Healthcare Planning",
    "Digital Health Implementation",
    "Healthcare Staff Training",
    "Policy & Compliance Advisory",
    "Operational Excellence Consulting",
    "Quality Assurance & Accreditation",
    "Home Nursing Services",
    "Community Health Programs",
  ],
  values: [
    { icon: "Shield", name: "Integrity", description: "Honest and ethical in all dealings" },
    { icon: "Star", name: "Excellence", description: "Committed to the highest standards" },
    { icon: "Heart", name: "Compassion", description: "Patient-centered care always" },
    { icon: "Lightbulb", name: "Innovation", description: "Embracing new solutions" },
    { icon: "Users", name: "Collaboration", description: "Working together for better outcomes" },
    { icon: "Target", name: "Impact", description: "Focused on meaningful results" },
  ],
  specialNote:
    "At BEFAST, we believe that quality healthcare is not a privilege but a right. Our mission extends beyond consulting—we are partners in your journey toward healthcare excellence.",
};

/** `cta` decides where each service card leads: a pre-filled search, or a phone call. */
export interface NursingService {
  icon: string;
  title: string;
  description: string;
  cta: { kind: "search"; query: string } | { kind: "call"; label: string };
}

export const nursingServices: NursingService[] = [
  {
    icon: "Stethoscope",
    title: "Skilled Nursing Care",
    description: "Professional registered nurses providing medical care, wound management, medication administration, and health monitoring at home.",
    cta: { kind: "search", query: "type=NURSE" },
  },
  {
    icon: "UserCheck",
    title: "Patient Care Takers",
    description: "Dedicated caregivers offering personalized assistance with daily activities, hygiene, mobility, and emotional support.",
    cta: { kind: "search", query: "type=NURSE" },
  },
  {
    icon: "HeartHandshake",
    title: "Elderly Support & Companionship",
    description: "Compassionate care focused on enhancing quality of life for seniors through companionship, supervision, and assistance.",
    cta: { kind: "search", query: "specialty=elderly" },
  },
  {
    icon: "Activity",
    title: "Post-Surgery Home Care",
    description: "Specialized recovery support including wound care, physical therapy assistance, and monitoring during the healing process.",
    cta: { kind: "search", query: "specialty=post-surgery" },
  },
  {
    icon: "Bed",
    title: "Bedridden Patient Care",
    description: "Comprehensive care for immobile patients including positioning, pressure sore prevention, and hygiene maintenance.",
    cta: { kind: "search", query: "type=NURSE" },
  },
  {
    icon: "Syringe",
    title: "Medical Procedures at Home",
    description: "Safe administration of injections, IV therapy, catheter care, and other medical procedures in the comfort of home.",
    cta: { kind: "search", query: "type=NURSE" },
  },
  {
    icon: "Video",
    title: "Doctors Consultation",
    description: "Connect with qualified doctors through online video consultations or schedule in-person visits for comprehensive medical advice and treatment.",
    cta: { kind: "search", query: "type=DOCTOR" },
  },
  {
    icon: "Ambulance",
    title: "Emergency & Trauma Care Reference",
    description: "Immediate referral support for emergency, critical, and accident & trauma cases with quick coordination to appropriate medical facilities.",
    cta: { kind: "call", label: "Call for referral" },
  },
];

export const testimonials = [
  {
    name: "Rohan M.",
    role: "Patient Family Member",
    content: "The home nursing team from BEFAST was exceptional. They took care of my father with such professionalism and compassion. Highly recommended!",
    rating: 5,
  },
  {
    name: "Meera S.",
    role: "Healthcare Administrator",
    content: "BEFAST's consulting services transformed our hospital operations. Their strategic insights and hands-on approach made a real difference.",
    rating: 5,
  },
  {
    name: "Arjun K.",
    role: "Patient",
    content: "After my surgery, the home care team made my recovery so much smoother. They were always punctual, caring, and highly skilled.",
    rating: 5,
  },
];

export const howItWorks = [
  { icon: "Search", title: "Search and compare", text: "Filter verified nurses and doctors by specialty, city and the day you need care." },
  { icon: "CalendarCheck", title: "Pick a time", text: "See live availability and choose one to four hours that suit the family." },
  { icon: "ShieldCheck", title: "Pay securely", text: "Pay online with UPI, cards or netbanking. Your slot is held while you check out." },
  { icon: "Home", title: "Care at home", text: "Message your professional, get reminders, and review the visit afterwards." },
];

export const faqs = [
  { q: "How do I book a nurse or doctor?", a: "Create a free account, search by specialty and city, choose a time slot, and pay online. The visit is confirmed instantly and both of you get a notification." },
  { q: "Are the professionals verified?", a: "Yes. Our team checks each nurse's and doctor's registration number before their profile is listed. Unverified profiles never appear in search." },
  { q: "What if I need to cancel or reschedule?", a: "You can reschedule any confirmed visit up to 24 hours before it starts at no charge. Cancel 24 hours or more ahead for a full refund; later cancellations get a 50% refund. If a professional cancels, you are always refunded in full." },
  { q: "Is this for emergencies?", a: "No. In an emergency call 108 or go to the nearest hospital. For emergency and trauma referrals you can also call us and we'll help coordinate with the right medical facility." },
  { q: "How do I pay?", a: "You can pay online (UPI, debit or credit card, or netbanking) through Razorpay, which handles card details securely, or choose to pay the professional in cash or UPI at the visit. Pay-at-visit bookings are confirmed instantly and there is nothing to pay up front." },
  { q: "Can I talk to the professional before the visit?", a: "Yes. Once you have a booking, you can message your nurse or doctor directly from your dashboard." },
];
