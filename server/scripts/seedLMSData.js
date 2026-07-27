import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';

// Models
import User from '../src/models/User.js';
import Course from '../src/models/Course.js';
import Faculty from '../src/models/Faculty.js';
import Batch from '../src/models/Batch.js';
import Lead from '../src/models/Lead.js';
import Student from '../src/models/Student.js';
import FeeStructure from '../src/models/FeeStructure.js';
import Installment from '../src/models/Installment.js';
import Payment from '../src/models/Payment.js';
import Attendance from '../src/models/Attendance.js';
import Counter from '../src/models/Counter.js';

dotenv.config({ path: '../.env' });

// ============ DATABASE CONNECTION ============
// Connects to real MongoDB (local or from .env MONGODB_URI)
const MONGODB_URI = process.env.MONGODB_URI || process.env.MONGO_URI || 'mongodb://localhost:27017/LMS-DB';

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(MONGODB_URI, {
      serverSelectionTimeoutMS: 5000,
      maxPoolSize: 10,
    });
    console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
    console.log(`✅ Database: ${conn.connection.name}`);
  } catch (error) {
    console.error('❌ MongoDB connection failed:', error.message);
    process.exit(1);
  }
};

// ============ CONFIGURATION ============
const MONTHS_OF_DATA = 6;
const COURSES_COUNT = 8;
const FACULTY_COUNT = 8;
const BATCHES_COUNT = 16;
const LEADS_COUNT = 80;
const CONVERSION_RATE = 0.45; // 45% conversion
const DIRECT_ADMISSION_RATE = 0.3; // 30% direct admissions
const FEE_COLLECTION_RATE = 0.75; // 75% of installments paid
const OVERDUE_RATE = 0.15; // 15% overdue
const WAIVED_RATE = 0.05; // 5% waived
const COMPLETION_RATE = 0.35; // 35% completed courses
const ATTENDANCE_RATE = 0.85; // 85% attendance rate

const COURSES_DATA = [
  { name: 'Full Stack Web Development', category: 'Programming', duration: { value: 6, unit: 'months' }, totalFee: 85000, registrationFee: 5000, concepts: ['HTML/CSS', 'JavaScript', 'React', 'Node.js', 'MongoDB', 'Deployment', 'Project'] },
  { name: 'Data Science & Machine Learning', category: 'Data Science', duration: { value: 6, unit: 'months' }, totalFee: 95000, registrationFee: 5000, concepts: ['Python', 'Statistics', 'ML Algorithms', 'Deep Learning', 'NLP', 'Projects'] },
  { name: 'Python Programming', category: 'Programming', duration: { value: 3, unit: 'months' }, totalFee: 35000, registrationFee: 3000, concepts: ['Basics', 'OOP', 'Data Structures', 'Libraries', 'Web Scraping', 'Projects'] },
  { name: 'Digital Marketing', category: 'Marketing', duration: { value: 4, unit: 'months' }, totalFee: 45000, registrationFee: 3000, concepts: ['SEO', 'SEM', 'Social Media', 'Email Marketing', 'Analytics', 'Strategy'] },
  { name: 'UI/UX Design', category: 'Design', duration: { value: 4, unit: 'months' }, totalFee: 55000, registrationFee: 3000, concepts: ['Design Principles', 'Figma', 'User Research', 'Prototyping', 'Usability Testing', 'Portfolio'] },
  { name: 'Cloud Computing (AWS)', category: 'Cloud', duration: { value: 3, unit: 'months' }, totalFee: 40000, registrationFee: 3000, concepts: ['EC2', 'S3', 'RDS', 'Lambda', 'VPC', 'Certification Prep'] },
  { name: 'Mobile App Development (React Native)', category: 'Programming', duration: { value: 4, unit: 'months' }, totalFee: 60000, registrationFee: 3000, concepts: ['React Native Basics', 'Navigation', 'State Management', 'Native Modules', 'App Store Deployment'] },
  { name: 'Cybersecurity Fundamentals', category: 'Security', duration: { value: 4, unit: 'months' }, totalFee: 50000, registrationFee: 3000, concepts: ['Network Security', 'Ethical Hacking', 'Cryptography', 'Compliance', 'Incident Response'] },
];

const FACULTY_DATA = [
  { name: 'Dr. Rajesh Kumar', email: 'rajesh.kumar@toptel.in', mobile: '9876543210', qualifications: 'Ph.D. Computer Science, M.Tech', skills: ['Full Stack', 'System Design', 'Architecture'], courses: ['Full Stack Web Development', 'Cloud Computing (AWS)'] },
  { name: 'Priya Sharma', email: 'priya.sharma@toptel.in', mobile: '9876543211', qualifications: 'M.Tech Data Science', skills: ['Python', 'Machine Learning', 'Deep Learning', 'NLP'], courses: ['Data Science & Machine Learning', 'Python Programming'] },
  { name: 'Amit Patel', email: 'amit.patel@toptel.in', mobile: '9876543212', qualifications: 'MCA, AWS Certified', skills: ['React', 'Node.js', 'AWS', 'DevOps'], courses: ['Full Stack Web Development', 'Mobile App Development (React Native)'] },
  { name: 'Sneha Reddy', email: 'sneha.reddy@toptel.in', mobile: '9876543213', qualifications: 'M.Des, UI/UX Certified', skills: ['Figma', 'User Research', 'Prototyping', 'Design Systems'], courses: ['UI/UX Design'] },
  { name: 'Vikram Singh', email: 'vikram.singh@toptel.in', mobile: '9876543214', qualifications: 'MBA Marketing, Google Ads Certified', skills: ['SEO', 'SEM', 'Social Media', 'Analytics'], courses: ['Digital Marketing'] },
  { name: 'Anita Desai', email: 'anita.desai@toptel.in', mobile: '9876543215', qualifications: 'M.Tech Cybersecurity, CEH', skills: ['Network Security', 'Ethical Hacking', 'Compliance'], courses: ['Cybersecurity Fundamentals'] },
  { name: 'Rohit Gupta', email: 'rohit.gupta@toptel.in', mobile: '9876543216', qualifications: 'B.Tech CSE, Full Stack Developer', skills: ['Python', 'Django', 'FastAPI', 'PostgreSQL'], courses: ['Python Programming', 'Full Stack Web Development'] },
  { name: 'Meera Iyer', email: 'meera.iyer@toptel.in', mobile: '9876543217', qualifications: 'M.Sc Statistics, Data Analyst', skills: ['Statistics', 'Tableau', 'Power BI', 'Excel'], courses: ['Data Science & Machine Learning'] },
];

const LEAD_SOURCES = ['Website', 'Walk-In', 'WhatsApp', 'Facebook', 'Instagram', 'Google Ads', 'Referral', 'JustDial', 'Other'];
const LEAD_STATUSES = ['New', 'Contacted', 'Follow-up Pending', 'Demo Scheduled', 'Demo Attended', 'Interested', 'Not Interested', 'Converted', 'Deleted'];
const GENDERS = ['Male', 'Female', 'Other'];
const CITIES = ['Mumbai', 'Delhi', 'Bangalore', 'Hyderabad', 'Chennai', 'Pune', 'Kolkata', 'Ahmedabad', 'Jaipur', 'Lucknow'];
const EDUCATION_LEVELS = ['10th', '12th', 'Diploma', 'B.Tech', 'B.Sc', 'BCA', 'M.Tech', 'MCA', 'MBA', 'Other'];
const PAYMENT_MODES = ['Cash', 'Card', 'UPI', 'Bank Transfer', 'Cheque', 'Online'];
const STUDENT_STATUSES = ['Active', 'On Hold', 'Completed', 'Dropped'];

const INDIAN_NAMES = [
  'Aarav', 'Aditya', 'Arjun', 'Dev', 'Dhruv', 'Harsh', 'Ishaan', 'Kabir', 'Karan', 'Krishna',
  'Lakshya', 'Manav', 'Neel', 'Om', 'Parth', 'Raghav', 'Rohan', 'Rudra', 'Shaurya', 'Shivansh',
  'Aadhya', 'Ananya', 'Anika', 'Avni', 'Diya', 'Ira', 'Kiara', 'Myra', 'Navya', 'Prisha',
  'Riya', 'Saisha', 'Shreya', 'Siya', 'Tara', 'Vanya', 'Aarohi', 'Anaya', 'Ishita', 'Kavya',
  'Amit', 'Rajesh', 'Suresh', 'Mahesh', 'Rakesh', 'Deepak', 'Sanjay', 'Vijay', 'Ajay', 'Sunil',
  'Priya', 'Neha', 'Pooja', 'Anjali', 'Sunita', 'Kavita', 'Shilpa', 'Ritu', 'Meena', 'Seema',
  'Rahul', 'Vivek', 'Amit', 'Sumit', 'Ankit', 'Mohit', 'Rohit', 'Sachin', 'Nitin', 'Gaurav'
];

const INDIAN_SURNAMES = [
  'Sharma', 'Verma', 'Gupta', 'Singh', 'Kumar', 'Agarwal', 'Jain', 'Patel', 'Shah', 'Mehta',
  'Reddy', 'Nair', 'Iyer', 'Menon', 'Pillai', 'Rao', 'Naidu', 'Chowdhury', 'Banerjee', 'Mukherjee',
  'Das', 'Ghosh', 'Chatterjee', 'Bose', 'Sen', 'Pal', 'Dutta', 'Kar', 'Saha', 'Mondal'
];

const STREETS = [
  'MG Road', 'FC Road', 'JM Road', 'SB Road', 'Bajirao Road', 'Tilak Road', 'Law College Road',
  'Karve Road', 'Baner Road', 'Aundh Road', 'Wakad Road', 'Hinjewadi Road', 'Kharadi Road',
  'Viman Nagar Road', 'Kalyani Nagar Road', 'Koregaon Park Road', 'Bund Garden Road', 'Camp Road'
];

// ============ UTILITY FUNCTIONS ============
const randomItem = (arr) => arr[Math.floor(Math.random() * arr.length)];
const randomInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const randomDate = (start, end) => new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()));
const randomPhone = () => `9${randomInt(100000000, 999999999)}`;
const randomName = () => `${randomItem(INDIAN_NAMES)} ${randomItem(INDIAN_SURNAMES)}`;
const randomAddress = () => ({
  street: `${randomInt(1, 500)}, ${randomItem(STREETS)}`,
  city: randomItem(CITIES),
  state: randomItem(['Maharashtra', 'Delhi', 'Karnataka', 'Telangana', 'Tamil Nadu', 'Rajasthan', 'Uttar Pradesh', 'Gujarat', 'West Bengal']),
  pincode: `${randomInt(400000, 411062)}`
});
const randomEmail = (name) => `${name.toLowerCase().replace(/[\s.]+/g, '.').replace(/[^a-z0-9.]/g, '')}${randomInt(1, 999)}@toptel.com`;
const makePassword = (name) => `${name.replace(/\s+/g, '')}@123`;

// Helper to get random date in last N months
const randomDateInLastMonths = (months) => {
  const end = new Date();
  const start = new Date();
  start.setMonth(start.getMonth() - months);
  return randomDate(start, end);
};

// Helper to get random date between two dates
const randomDateBetween = (start, end) => randomDate(start, end);

// Generate receipt number
let receiptCounter = 1000;
const generateReceiptNo = () => `RCPT-${Date.now()}-${receiptCounter++}`;

// Generate student ID
let studentCounter = 1000;
const generateStudentId = () => `STU${new Date().getFullYear()}${String(studentCounter++).padStart(4, '0')}`;

// Generate admission number
let admissionCounter = 1000;
const generateAdmissionNo = () => `ADM${new Date().getFullYear()}${String(admissionCounter++).padStart(4, '0')}`;

// Generate lead ID
let leadCounter = 1000;
const generateLeadId = () => `LEAD${new Date().getFullYear()}${String(leadCounter++).padStart(4, '0')}`;

// ============ MAIN SEED FUNCTION ============
async function seedLMSData() {
  try {
    await connectDB();
    console.log('✅ Connected to MongoDB');

    // ============ CLEAR EXISTING DATA ============
    console.log('\n🧹 Clearing existing data...');
    await Promise.all([
      User.deleteMany({}),
      Course.deleteMany({}),
      Faculty.deleteMany({}),
      Batch.deleteMany({}),
      Lead.deleteMany({}),
      Student.deleteMany({}),
      FeeStructure.deleteMany({}),
      Installment.deleteMany({}),
      Payment.deleteMany({}),
      Attendance.deleteMany({}),
      Counter.deleteMany({}),
    ]);
    console.log('✅ Cleared all collections');

    // Reset counters
    await Counter.deleteMany({});
    await Counter.create([
      { _id: 'studentId', seq: 1000, year: new Date().getFullYear() },
      { _id: 'admissionNumber', seq: 1000, year: new Date().getFullYear() },
      { _id: 'leadId', seq: 1000, year: new Date().getFullYear() },
      { _id: 'receiptNo', seq: 1000 },
    ]);
    receiptCounter = 1000;
    studentCounter = 1000;
    admissionCounter = 1000;
    leadCounter = 1000;

    // ============ CREATE ADMIN USER ============
    console.log('\n👤 Creating admin user...');
    const adminUser = await User.create({
      name: 'Admin User',
      email: 'admin@toptel.in',
      password: 'AdminUser@123',
      role: 'admin',
      isActive: true,
    });
    console.log('✅ Admin user created:', adminUser.email);

    // ============ CREATE FIXED STUDENT USER (for testing) ============
    console.log('\n👤 Creating fixed student user...');
    const fixedStudentUser = await User.create({
      name: 'Rahul Sharma',
      email: 'rahul@toptel.in',
      password: makePassword('Rahul Sharma'),
      role: 'student',
      isActive: true,
    });
    console.log('✅ Fixed student user created:', fixedStudentUser.email);

    // Track all login credentials for final display
    const credentials = [
      { name: adminUser.name, email: adminUser.email, password: 'AdminUser@123', role: 'admin' },
    ];

    // ============ CREATE COURSES ============
    console.log('\n📚 Creating courses...');
    const courses = [];
    for (const courseData of COURSES_DATA) {
      const course = await Course.create({
        ...courseData,
        status: 'Active',
        isCertificateEligible: true,
        concepts: courseData.concepts.map((name, idx) => ({ name, order: idx + 1, isCompleted: false })),
      });
      courses.push(course);
    }
    console.log(`✅ Created ${courses.length} courses`);

    // ============ CREATE FACULTY ============
    console.log('\n👨‍🏫 Creating faculty...');
    const facultyList = [];
    for (let i = 0; i < FACULTY_COUNT; i++) {
      const fData = FACULTY_DATA[i % FACULTY_DATA.length];
      const courseRefs = courses.filter(c => fData.courses.includes(c.name)).map(c => c._id);
      
      const faculty = await Faculty.create({
        name: fData.name,
        email: fData.email,
        mobile: fData.mobile,
        qualifications: fData.qualifications,
        skills: fData.skills,
        courses: courseRefs,
        joiningDate: randomDateInLastMonths(MONTHS_OF_DATA + 2), // Joined before batches started
        status: 'Active',
      });
      facultyList.push(faculty);
    }
    console.log(`✅ Created ${facultyList.length} faculty members`);

    // ============ CREATE BATCHES (over 6 months) ============
    console.log('\n📅 Creating batches over last 6 months...');
    const batches = [];
    const today = new Date();
    
    for (let i = 0; i < BATCHES_COUNT; i++) {
      const course = randomItem(courses);
      const faculty = randomItem(facultyList);
      
      // Stagger batch start dates over 6 months
      const monthOffset = randomInt(0, MONTHS_OF_DATA - 1);
      const startDate = new Date(today);
      startDate.setMonth(startDate.getMonth() - monthOffset);
      startDate.setDate(randomInt(1, 28));
      
      // Duration based on course
      const durationMonths = course.duration.unit === 'months' ? course.duration.value : 
                            course.duration.unit === 'days' ? Math.ceil(course.duration.value / 30) : 3;
      const endDate = new Date(startDate);
      endDate.setMonth(endDate.getMonth() + durationMonths);
      
      // Determine status based on dates
      let status = 'Upcoming';
      if (endDate < today) status = 'Completed';
      else if (startDate <= today && endDate >= today) status = 'Active';
      else if (startDate > today) status = 'Upcoming';
      
      const batch = await Batch.create({
        name: `${course.name} - ${startDate.toLocaleString('default', { month: 'short' })} ${startDate.getFullYear()} Batch`,
        courseId: course._id,
        facultyId: faculty._id,
        facultyIds: [faculty._id],
        startDate,
        endDate,
        timing: {
          startTime: `${randomInt(9, 11)}:00`,
          endTime: `${randomInt(13, 18)}:00`,
        },
        days: ['Monday', 'Wednesday', 'Friday'].slice(0, randomInt(2, 3)),
        mode: randomItem(['Online', 'In-Person', 'Hybrid']),
        maxCapacity: randomInt(20, 40),
        enrolledCount: 0, // Will update after student creation
        status,
      });
      batches.push(batch);
    }
    console.log(`✅ Created ${batches.length} batches`);

    // ============ CREATE LEADS (over 6 months) ============
    console.log('\n📋 Creating leads over 6 months...');
    const leads = [];
    const leadsToConvert = [];
    
    for (let i = 0; i < LEADS_COUNT; i++) {
      const name = randomName();
      const mobile = randomPhone();
      const email = randomEmail(name);
      const course = randomItem(courses);
      const createdAt = randomDateInLastMonths(MONTHS_OF_DATA);
      
      // Determine lead status - some converted, some in pipeline
      const isConverted = Math.random() < CONVERSION_RATE && createdAt < new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000); // Only convert if created > 30 days ago
      
      let status = randomItem(LEAD_STATUSES.filter(s => s !== 'Converted' && s !== 'Deleted'));
      let convertedAt = null;
      let convertedStudentId = null;
      
      if (isConverted) {
        status = 'Converted';
        convertedAt = randomDateBetween(new Date(createdAt.getTime() + 7 * 24 * 60 * 60 * 1000), new Date(Math.min(createdAt.getTime() + 60 * 24 * 60 * 60 * 1000, today.getTime())));
        leadsToConvert.push({ lead: null, courseId: course._id, convertedAt }); // Will fill lead after creation
      }

      const lead = await Lead.create({
        name,
        mobile,
        whatsapp: Math.random() > 0.3 ? mobile : undefined,
        email: Math.random() > 0.2 ? email : undefined,
        gender: randomItem(GENDERS),
        education: randomItem(EDUCATION_LEVELS),
        city: randomItem(CITIES),
        courseInterested: course._id,
        source: randomItem(LEAD_SOURCES),
        status,
        assignedCounselor: randomItem(['Rajesh', 'Priya', 'Amit', 'Sneha', 'Vikram']),
        notes: `Inquired about ${course.name}. ${isConverted ? 'Converted after demo.' : 'Follow up needed.'}`,
        demo: {
          scheduledDate: Math.random() > 0.4 ? randomDateBetween(createdAt, new Date(Math.min(createdAt.getTime() + 30 * 24 * 60 * 60 * 1000, today.getTime()))) : undefined,
          scheduledTime: Math.random() > 0.4 ? `${randomInt(10, 16)}:00` : undefined,
          mode: Math.random() > 0.4 ? randomItem(['Online', 'In-Person']) : undefined,
          attended: Math.random() > 0.3,
        },
        followUps: Array.from({ length: randomInt(0, 3) }, (_, idx) => ({
          date: randomDateBetween(createdAt, new Date(Math.min(createdAt.getTime() + (idx + 1) * 14 * 24 * 60 * 60 * 1000, today.getTime()))),
          notes: `Follow up ${idx + 1}: Discussed course details and fees.`,
          nextAction: idx < 2 ? 'Schedule demo' : 'Close lead',
          conductedBy: randomItem(['Rajesh', 'Priya', 'Amit', 'Sneha', 'Vikram']),
        })),
        isConverted,
        convertedAt,
        convertedStudentId: null, // Will update after student creation
        createdAt,
        updatedAt: convertedAt || new Date(Math.min(createdAt.getTime() + 30 * 24 * 60 * 60 * 1000, today.getTime())),
      });
      
      if (isConverted) {
        leadsToConvert.find(l => l.convertedAt === convertedAt).lead = lead;
      }
      leads.push(lead);
    }
    console.log(`✅ Created ${leads.length} leads (${leadsToConvert.length} converted)`);

    // ============ CREATE STUDENTS (from leads + direct admissions) ============
    console.log('\n👨‍🎓 Creating students...');
    const students = [];
    const studentLeads = []; // Track which student came from which lead
    
    // Students from converted leads
    for (const conversion of leadsToConvert) {
      const lead = conversion.lead;
      const courseId = conversion.courseId;
      
      // Find suitable batch for this course
      const suitableBatches = batches.filter(b => 
        b.courseId.toString() === courseId.toString() && 
        b.startDate <= conversion.convertedAt &&
        (b.status === 'Active' || b.status === 'Completed')
      );
      
      if (suitableBatches.length === 0) continue;
      
      const batch = randomItem(suitableBatches);
      const enrollmentDate = new Date(Math.max(conversion.convertedAt, batch.startDate));
      
      // Determine completion
      const isCompleted = batch.status === 'Completed' && Math.random() < COMPLETION_RATE;
      const completionDate = isCompleted ? randomDateBetween(enrollmentDate, batch.endDate) : null;
      const status = isCompleted ? 'Completed' : (batch.status === 'Active' ? 'Active' : 'On Hold');
      
      const studentUser = await User.create({
        name: lead.name,
        email: lead.email || randomEmail(lead.name),
        password: makePassword(lead.name),
        role: 'student',
        isActive: true,
      });
      credentials.push({ name: lead.name, email: studentUser.email, password: makePassword(lead.name), role: 'student' });

      const student = await Student.create({
        studentId: generateStudentId(),
        admissionNumber: generateAdmissionNo(),
        userId: studentUser._id,
        leadId: lead._id,
        name: lead.name,
        dob: randomDate(new Date(1990, 0, 1), new Date(2005, 11, 31)),
        gender: lead.gender,
        mobile: lead.mobile,
        whatsapp: lead.whatsapp,
        email: lead.email || studentUser.email,
        address: randomAddress(),
        qualification: lead.education,
        institution: `${lead.education} Graduate`,
        passingYear: randomInt(2015, 2024),
        parent: {
          name: `${randomItem(INDIAN_NAMES)} ${randomItem(INDIAN_SURNAMES)}`,
          mobile: randomPhone(),
          relation: randomItem(['Father', 'Mother', 'Guardian']),
        },
        emergencyContact: {
          name: `${randomItem(INDIAN_NAMES)} ${randomItem(INDIAN_SURNAMES)}`,
          mobile: randomPhone(),
        },
        courseId,
        batchId: batch._id,
        enrollmentDate,
        completionDate,
        status,
        createdAt: enrollmentDate,
        updatedAt: completionDate || new Date(),
      });
      
      await User.findByIdAndUpdate(studentUser._id, { studentRef: student._id });

      students.push(student);
      studentLeads.push({ student, lead });
      batch.enrolledCount++;
      
      // Update lead with converted student ID
      await Lead.findByIdAndUpdate(lead._id, { 
        convertedStudentId: student._id,
        isConverted: true,
        convertedAt: conversion.convertedAt,
      });
    }

    // Direct admissions (students who joined without lead)
    const directAdmissionsCount = Math.floor(students.length * DIRECT_ADMISSION_RATE / (1 - DIRECT_ADMISSION_RATE));
    for (let i = 0; i < directAdmissionsCount; i++) {
      const name = randomName();
      const course = randomItem(courses);
      const suitableBatches = batches.filter(b => 
        b.courseId.toString() === course._id.toString() && 
        (b.status === 'Active' || b.status === 'Completed')
      );
      
      if (suitableBatches.length === 0) continue;
      
      const batch = randomItem(suitableBatches);
      const enrollmentDate = randomDateBetween(batch.startDate, new Date(Math.min(batch.endDate, today)));
      
      const isCompleted = batch.status === 'Completed' && Math.random() < COMPLETION_RATE;
      const completionDate = isCompleted ? randomDateBetween(enrollmentDate, batch.endDate) : null;
      const status = isCompleted ? 'Completed' : (batch.status === 'Active' ? 'Active' : 'On Hold');
      
      // Create user for student (skip if using fixed student user)
      let user;
      if (i === 0 && fixedStudentUser) {
        user = fixedStudentUser; // Use the fixed test student for first direct admission
        credentials.push({ name: user.name, email: user.email, password: makePassword('Rahul Sharma'), role: 'student' });
      } else {
        user = await User.create({
          name,
          email: randomEmail(name),
          password: makePassword(name),
          role: 'student',
          isActive: true,
        });
        credentials.push({ name, email: user.email, password: makePassword(name), role: 'student' });
      }
      
      const student = await Student.create({
        studentId: generateStudentId(),
        admissionNumber: generateAdmissionNo(),
        userId: user._id,
        leadId: null, // Direct admission
        name,
        dob: randomDate(new Date(1990, 0, 1), new Date(2005, 11, 31)),
        gender: randomItem(GENDERS),
        mobile: randomPhone(),
        whatsapp: randomPhone(),
        email: randomEmail(name),
        address: randomAddress(),
        qualification: randomItem(EDUCATION_LEVELS),
        institution: `${randomItem(EDUCATION_LEVELS)} Institute`,
        passingYear: randomInt(2015, 2024),
        parent: {
          name: `${randomItem(INDIAN_NAMES)} ${randomItem(INDIAN_SURNAMES)}`,
          mobile: randomPhone(),
          relation: randomItem(['Father', 'Mother', 'Guardian']),
        },
        emergencyContact: {
          name: `${randomItem(INDIAN_NAMES)} ${randomItem(INDIAN_SURNAMES)}`,
          mobile: randomPhone(),
        },
        courseId: course._id,
        batchId: batch._id,
        enrollmentDate,
        completionDate,
        status,
        createdAt: enrollmentDate,
        updatedAt: completionDate || new Date(),
      });
      
      await User.findByIdAndUpdate(user._id, { studentRef: student._id });

      students.push(student);
      batch.enrolledCount++;
    }

    // Update batch enrolled counts
    for (const batch of batches) {
      await Batch.findByIdAndUpdate(batch._id, { enrolledCount: batch.enrolledCount });
    }

    console.log(`✅ Created ${students.length} students (${studentLeads.length} from leads, ${directAdmissionsCount} direct)`);

    // ============ CREATE FEE STRUCTURES ============
    console.log('\n💰 Creating fee structures...');
    const feeStructures = [];
    
    for (const student of students) {
      const course = courses.find(c => c._id.toString() === student.courseId.toString());
      const batch = batches.find(b => b._id.toString() === student.batchId.toString());
      
      // Add some variation in fees (discounts, scholarships)
      const baseFee = course.totalFee;
      const registrationFee = course.registrationFee;
      const discount = Math.random() < 0.2 ? randomInt(2000, 15000) : 0;
      const discountReason = discount > 0 ? randomItem(['Early Bird', 'Referral', 'Merit', 'Financial Aid', 'Alumni']) : '';
      const scholarship = Math.random() < 0.1 ? randomInt(5000, 20000) : 0;
      
      const netPayable = baseFee + registrationFee - discount - scholarship;
      const totalInstallments = randomInt(2, 6);
      
      const feeStructure = await FeeStructure.create({
        studentId: student._id,
        courseId: course._id,
        totalFee: baseFee,
        registrationFee,
        discount,
        discountReason,
        scholarship,
        netPayable,
        amountPaid: 0,
        amountPending: netPayable,
        totalInstallments,
      });
      
      feeStructures.push(feeStructure);
    }
    console.log(`✅ Created ${feeStructures.length} fee structures`);

    // ============ CREATE INSTALLMENTS ============
    console.log('\n📅 Creating installments...');
    const installments = [];
    
    for (const feeStructure of feeStructures) {
      const student = students.find(s => s._id.toString() === feeStructure.studentId.toString());
      const batch = batches.find(b => b._id.toString() === student.batchId.toString());
      
      const installmentAmount = Math.floor(feeStructure.netPayable / feeStructure.totalInstallments);
      let remainingAmount = feeStructure.netPayable;
      
      for (let i = 1; i <= feeStructure.totalInstallments; i++) {
        const amount = i === feeStructure.totalInstallments ? remainingAmount : installmentAmount;
        remainingAmount -= amount;
        
        // Due dates spread over batch duration
        const batchDurationMonths = Math.max(1, Math.ceil((batch.endDate - batch.startDate) / (1000 * 60 * 60 * 24 * 30)));
        const dueDate = new Date(batch.startDate);
        dueDate.setMonth(dueDate.getMonth() + Math.floor((i - 1) * batchDurationMonths / feeStructure.totalInstallments));
        dueDate.setDate(randomInt(1, 28));
        
        // Determine status based on dates and probabilities
        let status = 'Pending';
        let paidAt = null;
        
        if (dueDate < today) {
          const rand = Math.random();
          if (rand < FEE_COLLECTION_RATE) {
            status = 'Paid';
            paidAt = randomDateBetween(dueDate, new Date(Math.min(dueDate.getTime() + 30 * 24 * 60 * 60 * 1000, today.getTime())));
          } else if (rand < FEE_COLLECTION_RATE + OVERDUE_RATE) {
            status = 'Overdue';
          } else if (rand < FEE_COLLECTION_RATE + OVERDUE_RATE + WAIVED_RATE) {
            status = 'Waived';
            paidAt = dueDate;
          }
        }
        
        const installment = await Installment.create({
          feeStructureId: feeStructure._id,
          studentId: student._id,
          installmentNumber: i,
          amount,
          dueDate,
          status,
          paidAt,
        });
        
        installments.push(installment);
      }
    }
    console.log(`✅ Created ${installments.length} installments`);

    // ============ CREATE PAYMENTS ============
    console.log('\n💳 Creating payments...');
    const payments = [];
    let totalRevenue = 0;
    
    for (const installment of installments) {
      if (installment.status === 'Paid' || installment.status === 'Waived') {
        const student = students.find(s => s._id.toString() === installment.studentId.toString());
        const feeStructure = feeStructures.find(fs => fs._id.toString() === installment.feeStructureId.toString());
        
        const paymentDate = installment.paidAt || installment.dueDate;
        const amount = installment.status === 'Waived' ? 0 : installment.amount;
        const paymentMode = installment.status === 'Waived' ? 'Online' : randomItem(PAYMENT_MODES);
        
        const payment = await Payment.create({
          studentId: student._id,
          installmentId: installment._id,
          feeStructureId: feeStructure._id,
          amount,
          paymentDate,
          paymentMode,
          referenceNo: paymentMode !== 'Cash' ? `REF${randomInt(100000, 999999)}` : undefined,
          receiptNo: generateReceiptNo(),
          receiptUrl: `/uploads/receipts/${generateReceiptNo()}.pdf`,
          notes: installment.status === 'Waived' ? 'Fee waived' : 'Payment received',
          recordedBy: randomItem(['Admin', 'Accountant', 'Counselor']),
          createdAt: paymentDate,
        });
        
        payments.push(payment);
        totalRevenue += amount;
        
        // Update fee structure
        await FeeStructure.findByIdAndUpdate(feeStructure._id, {
          $inc: { amountPaid: amount, amountPending: -amount },
        });
        
        // Update installment
        await Installment.findByIdAndUpdate(installment._id, {
          status: installment.status,
          paidAt: paymentDate,
        });
      }
    }
    console.log(`✅ Created ${payments.length} payments (Total Revenue: ₹${totalRevenue.toLocaleString()})`);

    // ============ CREATE ATTENDANCE ============
    console.log('\n📊 Creating attendance records...');
    let attendanceCount = 0;
    
    for (const batch of batches) {
      if (batch.status === 'Upcoming' || batch.enrolledCount === 0) continue;
      
      const batchStudents = students.filter(s => s.batchId.toString() === batch._id.toString());
      if (batchStudents.length === 0) continue;
      
      const course = courses.find(c => c._id.toString() === batch.courseId.toString());
      const concepts = course.concepts || [];
      
      // Generate class dates (based on batch schedule)
      const classDates = [];
      let currentDate = new Date(batch.startDate);
      const endDate = batch.status === 'Completed' ? batch.endDate : new Date(Math.min(batch.endDate, today));
      
      while (currentDate <= endDate) {
        const dayName = currentDate.toLocaleString('default', { weekday: 'long' });
        if (batch.days.includes(dayName)) {
          classDates.push(new Date(currentDate));
        }
        currentDate.setDate(currentDate.getDate() + 1);
      }
      
      // Limit to reasonable number of classes
      const maxClasses = Math.min(classDates.length, batchDurationMonths(batch) * 4 * 3); // ~3 classes per week
      const selectedDates = classDates.slice(0, maxClasses);
      
      for (let i = 0; i < selectedDates.length; i++) {
        const classDate = selectedDates[i];
        const concept = concepts[i % concepts.length] || { name: `Session ${i + 1}`, _id: `concept-${i}` };
        
        // Determine which faculty marked attendance
        const faculty = facultyList.find(f => f._id.toString() === batch.facultyId.toString());
        
        // Create attendance records for each student
        const records = [];
        for (const student of batchStudents) {
          // Skip if student joined after this class
          if (student.enrollmentDate > classDate) continue;
          // Skip if student completed before this class
          if (student.completionDate && student.completionDate < classDate) continue;
          
          const rand = Math.random();
          let status = 'Present';
          if (rand < 0.1) status = 'Absent';
          else if (rand < 0.15) status = 'Late';
          
          records.push({
            studentId: student._id,
            status,
            topic: concept.name,
            conceptId: concept._id?.toString() || concept.name,
          });
        }
        
        if (records.length > 0) {
          await Attendance.create({
            batchId: batch._id,
            date: classDate,
            markedBy: faculty?.name || 'System',
            topic: concept.name,
            conceptId: concept._id?.toString() || concept.name,
            records,
          });
          attendanceCount++;
        }
      }
    }
    console.log(`✅ Created ${attendanceCount} attendance records`);

    // ============ FINAL STATISTICS ============
    console.log('\n📊 ============ SEEDING COMPLETE ============');
    
    const stats = await Promise.all([
      Course.countDocuments(),
      Faculty.countDocuments(),
      Batch.countDocuments(),
      Lead.countDocuments(),
      Student.countDocuments(),
      FeeStructure.countDocuments(),
      Installment.countDocuments(),
      Payment.countDocuments(),
      Attendance.countDocuments(),
      User.countDocuments(),
    ]);
    
    console.log(`\n📚 Courses: ${stats[0]}`);
    console.log(`👨‍🏫 Faculty: ${stats[1]}`);
    console.log(`📅 Batches: ${stats[2]}`);
    console.log(`📋 Leads: ${stats[3]}`);
    console.log(`👨‍🎓 Students: ${stats[4]}`);
    console.log(`💰 Fee Structures: ${stats[5]}`);
    console.log(`📅 Installments: ${stats[6]}`);
    console.log(`💳 Payments: ${stats[7]}`);
    console.log(`📊 Attendance Records: ${stats[8]}`);
    console.log(`👤 Users: ${stats[9]}`);
    
    // Revenue stats
    const revenueStats = await Payment.aggregate([
      { $group: { 
        _id: { month: { $month: '$paymentDate' }, year: { $year: '$paymentDate' } },
        total: { $sum: '$amount' },
        count: { $sum: 1 }
      }},
      { $sort: { '_id.year': 1, '_id.month': 1 } }
    ]);
    
    console.log('\n💰 Monthly Revenue:');
    for (const month of revenueStats) {
      const monthName = new Date(month._id.year, month._id.month - 1).toLocaleString('default', { month: 'short', year: 'numeric' });
      console.log(`   ${monthName}: ₹${month.total.toLocaleString()} (${month.count} payments)`);
    }
    
    // Lead conversion stats
    const leadStats = await Lead.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]);
    
    console.log('\n📋 Lead Status Distribution:');
    for (const stat of leadStats) {
      console.log(`   ${stat._id}: ${stat.count}`);
    }
    
    // Student status stats
    const studentStats = await Student.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]);
    
    console.log('\n👨‍🎓 Student Status Distribution:');
    for (const stat of studentStats) {
      console.log(`   ${stat._id}: ${stat.count}`);
    }
    
    // Batch status stats
    const batchStats = await Batch.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]);
    
    console.log('\n📅 Batch Status Distribution:');
    for (const stat of batchStats) {
      console.log(`   ${stat._id}: ${stat.count}`);
    }

    console.log('\n🔑 ============ LOGIN CREDENTIALS ============');
    for (const cred of credentials) {
      console.log(`   ${cred.role === 'admin' ? '🛡️' : '👨‍🎓'} ${cred.name.padEnd(22)} | ${cred.email.padEnd(30)} | ${cred.password}`);
    }

    console.log('\n✅ Seeding completed successfully!');
    process.exit(0);
    
  } catch (error) {
    console.error('❌ Seeding failed:', error);
    process.exit(1);
  }
}

// ============ HELPER FUNCTIONS ============

function batchDurationMonths(batch) {
  const diff = batch.endDate - batch.startDate;
  return Math.max(1, Math.ceil(diff / (1000 * 60 * 60 * 24 * 30)));
}

// Run seeding
seedLMSData();