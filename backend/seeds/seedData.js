// backend/seeds/seedData.js
const mongoose = require('mongoose');
const dotenv = require('dotenv');
const User = require('../models/User');
const Doctor = require('../models/Doctor');
const Clinic = require('../models/Clinic');
const Appointment = require('../models/Appointment');
const Feedback = require('../models/Feedback');

dotenv.config();

const seedData = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB');

    // Clear existing data
    await User.deleteMany({});
    await Doctor.deleteMany({});
    await Clinic.deleteMany({});
    await Appointment.deleteMany({});
    await Feedback.deleteMany({});
    console.log('Cleared existing data');

    // Create Admin
    const admin = await User.create({
      name: 'Admin User',
      email: 'admin@doctorfinder.com',
      password: 'Admin@123',
      phone: '9876543210',
      role: 'admin',
      isApproved: true,
      address: {
        city: 'Mumbai',
        state: 'Maharashtra',
        country: 'India'
      }
    });
    console.log('✅ Admin created');

    // Create Clinics
    const clinics = [];
    const clinicData = [
      {
        name: 'City Hospital',
        type: 'Hospital',
        city: 'Mumbai',
        street: '123 Marine Drive'
      },
      {
        name: 'HealthCare Clinic',
        type: 'Clinic',
        city: 'Delhi',
        street: '45 Connaught Place'
      },
      {
        name: 'Apollo Diagnostics',
        type: 'Diagnostic Center',
        city: 'Bangalore',
        street: '78 MG Road'
      },
      {
        name: 'Max Super Speciality',
        type: 'Hospital',
        city: 'Pune',
        street: '90 FC Road'
      },
      {
        name: 'Fortis Clinic',
        type: 'Clinic',
        city: 'Hyderabad',
        street: '12 Banjara Hills'
      }
    ];

    for (let data of clinicData) {
      const clinicUser = await User.create({
        name: data.name,
        email: `${data.name.toLowerCase().replace(/ /g, '')}@example.com`,
        password: 'Clinic@123',
        phone: `98765${Math.floor(10000 + Math.random() * 90000)}`,
        role: 'clinic',
        isApproved: true,
        address: {
          city: data.city,
          state: 'Maharashtra',
          country: 'India'
        }
      });

      const clinic = await Clinic.create({
        user: clinicUser._id,
        name: data.name,
        type: data.type,
        registrationNumber: `REG${Math.floor(100000 + Math.random() * 900000)}`,
        address: {
          street: data.street,
          city: data.city,
          state: 'Maharashtra',
          zipCode: '400001',
          country: 'India'
        },
        contactNumber: clinicUser.phone,
        email: clinicUser.email,
        timings: {
          openingTime: '09:00',
          closingTime: '20:00'
        },
        facilities: ['Emergency Services', 'Pharmacy', 'Laboratory', 'X-Ray', 'Parking'],
        rating: {
          average: 4 + Math.random(),
          count: Math.floor(20 + Math.random() * 80)
        },
        verified: true
      });

      clinics.push(clinic);
    }
    console.log('✅ Clinics created');

    // Create Doctors
    const specializations = [
      'General Physician',
      'Cardiologist',
      'Dermatologist',
      'Pediatrician',
      'Orthopedic',
      'Gynecologist',
      'Psychiatrist',
      'Neurologist',
      'Dentist',
      'Ophthalmologist',
      'ENT Specialist',
      'Gastroenterologist'
    ];

    const doctorNames = [
      'Dr. Rajesh Kumar',
      'Dr. Priya Sharma',
      'Dr. Amit Patel',
      'Dr. Sneha Reddy',
      'Dr. Vikram Singh',
      'Dr. Anjali Desai',
      'Dr. Rahul Mehta',
      'Dr. Kavita Nair',
      'Dr. Suresh Iyer',
      'Dr. Pooja Gupta',
      'Dr. Arun Verma',
      'Dr. Deepa Shah',
      'Dr. Manoj Joshi',
      'Dr. Neha Kapoor',
      'Dr. Sanjay Rao'
    ];

    const doctors = [];
    for (let i = 0; i < 15; i++) {
      const doctorUser = await User.create({
        name: doctorNames[i],
        email: `doctor${i + 1}@example.com`,
        password: 'Doctor@123',
        phone: `98765${Math.floor(10000 + Math.random() * 90000)}`,
        role: 'doctor',
        isApproved: true,
        address: {
          city: clinics[i % clinics.length].address.city,
          state: 'Maharashtra',
          country: 'India'
        }
      });

      const clinic = clinics[i % clinics.length];
      const experience = Math.floor(5 + Math.random() * 20);
      
      const doctor = await Doctor.create({
        user: doctorUser._id,
        specialization: specializations[i % specializations.length],
        qualification: i % 2 === 0 ? 'MBBS, MD' : 'MBBS, MS',
        experience,
        registrationNumber: `MED${Math.floor(100000 + Math.random() * 900000)}`,
        fees: {
          consultation: 500 + Math.floor(Math.random() * 1500),
          followUp: 300
        },
        clinic: clinic._id,
        clinicName: clinic.name,
        clinicAddress: `${clinic.address.street}, ${clinic.address.city}`,
        about: `Experienced ${specializations[i % specializations.length]} with ${experience} years of practice.`,
        services: ['Consultation', 'Treatment', 'Follow-up'],
        languages: ['English', 'Hindi'],
        education: [
          {
            degree: 'MBBS',
            institution: 'All India Institute of Medical Sciences',
            year: 2000 + i
          }
        ],
        timeSlots: [
          {
            day: 'Monday',
            slots: [
              { startTime: '09:00', endTime: '09:30', isBooked: false },
              { startTime: '10:00', endTime: '10:30', isBooked: false },
              { startTime: '11:00', endTime: '11:30', isBooked: false }
            ]
          },
          {
            day: 'Tuesday',
            slots: [
              { startTime: '09:00', endTime: '09:30', isBooked: false },
              { startTime: '10:00', endTime: '10:30', isBooked: false }
            ]
          }
        ],
        rating: {
          average: 3.5 + Math.random() * 1.5,
          count: Math.floor(10 + Math.random() * 90)
        },
        totalAppointments: Math.floor(50 + Math.random() * 200),
        verified: true,
        availability: true
      });

      // Add doctor to clinic
      clinic.doctors.push(doctor._id);
      await clinic.save();

      doctors.push(doctor);
    }
    console.log('✅ Doctors created');

    // Create Patients
    const patients = [];
    for (let i = 0; i < 10; i++) {
      const patient = await User.create({
        name: `Patient ${i + 1}`,
        email: `patient${i + 1}@example.com`,
        password: 'Patient@123',
        phone: `98765${Math.floor(10000 + Math.random() * 90000)}`,
        role: 'patient',
        isApproved: true,
        address: {
          city: clinics[i % clinics.length].address.city,
          state: 'Maharashtra',
          country: 'India'
        },
        dateOfBirth: new Date(1980 + Math.floor(Math.random() * 30), Math.floor(Math.random() * 12), Math.floor(Math.random() * 28)),
        gender: i % 2 === 0 ? 'male' : 'female'
      });

      patients.push(patient);
    }
    console.log('✅ Patients created');

    // Create Sample Appointments
    const appointments = [];
    for (let i = 0; i < 20; i++) {
      const patient = patients[i % patients.length];
      const doctor = doctors[i % doctors.length];
      const statuses = ['pending', 'confirmed', 'completed', 'cancelled'];
      const status = statuses[Math.floor(Math.random() * statuses.length)];
      
      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + Math.floor(Math.random() * 30) - 15);

      const appointment = await Appointment.create({
        patient: patient._id,
        doctor: doctor._id,
        clinic: doctor.clinic,
        appointmentDate: futureDate,
        timeSlot: {
          startTime: '10:00',
          endTime: '10:30'
        },
        status,
        reasonForVisit: 'Regular checkup',
        symptoms: ['Fever', 'Headache'],
        paymentAmount: doctor.fees.consultation,
        paymentStatus: status === 'completed' ? 'paid' : 'pending'
      });

      appointments.push(appointment);
    }
    console.log('✅ Appointments created');

    // Create Sample Feedback
    const comments = [
      'Excellent doctor! Very caring and professional.',
      'Good experience overall. Doctor was knowledgeable.',
      'Average service. Long waiting time.',
      'Very satisfied with the treatment.',
      'Doctor explained everything clearly.'
    ];

    for (let i = 0; i < 15; i++) {
      const completedAppointment = appointments.find(a => a.status === 'completed');
      if (completedAppointment) {
        await Feedback.create({
          patient: completedAppointment.patient,
          doctor: completedAppointment.doctor,
          clinic: completedAppointment.clinic,
          appointment: completedAppointment._id,
          rating: 3 + Math.floor(Math.random() * 3),
          comment: comments[i % comments.length],
          aspects: {
            waitingTime: 3 + Math.floor(Math.random() * 3),
            staffBehavior: 4 + Math.floor(Math.random() * 2),
            cleanliness: 4 + Math.floor(Math.random() * 2),
            facilities: 3 + Math.floor(Math.random() * 3)
          },
          sentiment: i % 3 === 0 ? 'positive' : i % 3 === 1 ? 'neutral' : 'negative',
          wouldRecommend: Math.random() > 0.3
        });
      }
    }
    console.log('✅ Feedback created');

    console.log('\n🎉 Seed data created successfully!');
    console.log('\n📋 Login Credentials:');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('Admin:   admin@doctorfinder.com / Admin@123');
    console.log('Patient: patient1@example.com / Patient@123');
    console.log('Doctor:  doctor1@example.com / Doctor@123');
    console.log('Clinic:  cityhospital@example.com / Clinic@123');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

    process.exit(0);
  } catch (error) {
    console.error('Error seeding data:', error);
    process.exit(1);
  }
};

seedData();