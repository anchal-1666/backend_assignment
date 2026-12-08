import dotenv from 'dotenv';
import mongoose from 'mongoose';
import connectDB from '../config/db.js';
import User from '../models/User.js';
import Question from '../models/Question.js';

dotenv.config();

const SAMPLE_QUESTIONS = [
  {
    questionText: 'Which HTTP status code indicates that a resource was successfully created?',
    options: ['200 OK', '201 Created', '204 No Content', '400 Bad Request'],
    correctOptionIndex: 1,
    category: 'Web Fundamentals',
  },
  {
    questionText: 'In MongoDB, which method is used to insert a single document into a collection?',
    options: ['insertOne()', 'addOne()', 'pushDocument()', 'saveRecord()'],
    correctOptionIndex: 0,
    category: 'MongoDB',
  },
  {
    questionText: 'Which React hook is primarily used to manage local component state?',
    options: ['useEffect', 'useRef', 'useState', 'useMemo'],
    correctOptionIndex: 2,
    category: 'React',
  },
  {
    questionText: 'In Express.js, what does calling next() inside middleware do?',
    options: [
      'Terminates the HTTP response immediately',
      'Passes control to the next middleware or route handler',
      'Restarts the Express server',
      'Retries the database query',
    ],
    correctOptionIndex: 1,
    category: 'Express.js',
  },
  {
    questionText: 'What is the purpose of bcrypt when storing user passwords?',
    options: [
      'To compress passwords so they take less disk space',
      'To encrypt passwords reversibly for admin recovery',
      'To hash passwords securely with a salt before storing',
      'To convert passwords into JWT tokens',
    ],
    correctOptionIndex: 2,
    category: 'Security',
  },
  {
    questionText: 'Which JavaScript array method creates a new array populated with the results of calling a function on every element?',
    options: ['forEach()', 'filter()', 'map()', 'reduce()'],
    correctOptionIndex: 2,
    category: 'JavaScript',
  },
  {
    questionText: 'In Mongoose, what does setting `select: false` on a schema field achieve?',
    options: [
      'Prevents the field from being saved to MongoDB',
      'Excludes the field from query results unless explicitly selected',
      'Makes the field read-only after creation',
      'Deletes the field automatically after 24 hours',
    ],
    correctOptionIndex: 1,
    category: 'MongoDB',
  },
  {
    questionText: 'Which HTTP method is idempotent and typically used to replace or update an existing resource?',
    options: ['POST', 'PUT', 'CONNECT', 'TRACE'],
    correctOptionIndex: 1,
    category: 'Web Fundamentals',
  },
  {
    questionText: 'What is the default port used by MongoDB when running locally without custom configuration?',
    options: ['3306', '5432', '27017', '6379'],
    correctOptionIndex: 2,
    category: 'MongoDB',
  },
  {
    questionText: 'In React, why should list items rendered with `.map()` have a unique `key` prop?',
    options: [
      'To apply CSS styles automatically',
      'To help React identify which items changed, were added, or were removed',
      'To sort the array alphabetically',
      'To prevent API calls on re-render',
    ],
    correctOptionIndex: 1,
    category: 'React',
  },
  {
    questionText: 'Which Node.js global object holds environment variables?',
    options: ['global.config', 'window.env', 'process.env', 'os.variables'],
    correctOptionIndex: 2,
    category: 'Node.js',
  },
  {
    questionText: 'Which part of a JSON Web Token (JWT) contains claims such as user ID and expiration time?',
    options: ['Header', 'Payload', 'Signature', 'Salt'],
    correctOptionIndex: 1,
    category: 'Security',
  },
  {
    questionText: 'What does `await` do inside an `async` JavaScript function?',
    options: [
      'Blocks the entire Node.js event loop for all users',
      'Pauses execution of the async function until the Promise settles',
      'Converts synchronous code into a Web Worker',
      'Cancels pending network requests',
    ],
    correctOptionIndex: 1,
    category: 'JavaScript',
  },
  {
    questionText: 'Which CSS property makes a flex container wrap items onto multiple lines on smaller screens?',
    options: ['flex-direction: column', 'flex-wrap: wrap', 'justify-content: space-between', 'align-items: stretch'],
    correctOptionIndex: 1,
    category: 'CSS',
  },
  {
    questionText: 'Why should a test timer be validated on the backend using an expiration timestamp?',
    options: [
      'Because browsers cannot run `setInterval`',
      'So refreshing the page or manipulating client clocks cannot reset or bypass the deadline',
      'To reduce React bundle size',
      'Because MongoDB requires timestamps on every request',
    ],
    correctOptionIndex: 1,
    category: 'Architecture',
  },
];

const seedDatabase = async () => {
  try {
    await connectDB();

    let adminUser = await User.findOne({ email: 'admin@example.com' });
    if (!adminUser) {
      adminUser = await User.create({
        name: 'Demo Admin',
        email: 'admin@example.com',
        password: 'Admin@123',
        role: 'admin',
      });
      console.log('Created demo admin: admin@example.com / Admin@123');
    } else {
      console.log('Demo admin already exists: admin@example.com');
    }

    let studentUser = await User.findOne({ email: 'student@example.com' });
    if (!studentUser) {
      studentUser = await User.create({
        name: 'Demo Student',
        email: 'student@example.com',
        password: 'Student@123',
        role: 'student',
      });
      console.log('Created demo student: student@example.com / Student@123');
    } else {
      console.log('Demo student already exists: student@example.com');
    }

    let insertedCount = 0;
    for (const item of SAMPLE_QUESTIONS) {
      const exists = await Question.exists({ questionText: item.questionText });
      if (!exists) {
        await Question.create({
          ...item,
          createdBy: adminUser._id,
        });
        insertedCount += 1;
      }
    }

    const totalQuestions = await Question.countDocuments();
    console.log(
      `Seed complete. Newly inserted questions: ${insertedCount}. Total questions in DB: ${totalQuestions}.`
    );
  } catch (error) {
    console.error('Seed failed:', error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.connection.close();
  }
};

seedDatabase();
