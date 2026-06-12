## Toptel Skill Academy — Backend API

Institute management system backend combining LMS + CRM + ERP functionality.

### Tech Stack

- **Runtime:** Node.js
- **Framework:** Express.js
- **Database:** MongoDB Atlas (Mongoose ODM)
- **Authentication:** JWT (jsonwebtoken) + bcryptjs
- **File Upload:** Multer + Cloudinary
- **PDF Generation:** PDFKit
- **Validation:** Zod
- **Scheduling:** node-cron

### Setup

1. **Clone the repository**

```bash
git clone <repo-url>
cd server
```

2. **Install dependencies**

```bash
npm install
```

3. **Configure environment variables**

```bash
cp .env.example .env
```

Edit `.env` and fill in your values:

```
PORT=5000
MONGO_URI=mongodb+srv://<user>:<password>@cluster.mongodb.net/toptel-skill-academy
JWT_SECRET=your-super-secret-jwt-key
JWT_EXPIRE=30d
CLOUDINARY_CLOUD_NAME=your-cloud-name
CLOUDINARY_API_KEY=your-api-key
CLOUDINARY_API_SECRET=your-api-secret
NODE_ENV=development
CLIENT_URL=http://localhost:3000
```

4. **Seed admin user**

```bash
npm run seed
```

Default admin credentials:
- Email: `admin@toptel.com`
- Password: `Admin@123`

5. **Start development server**

```bash
npm run dev
```

Server runs at `http://localhost:5000`

### Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start server with nodemon (auto-restart on changes) |
| `npm start` | Start server in production mode |
| `npm run seed` | Seed default admin user |

### Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `PORT` | Yes | Server port (default: 5000) |
| `MONGO_URI` | Yes | MongoDB Atlas connection string |
| `JWT_SECRET` | Yes | Secret key for JWT token signing |
| `JWT_EXPIRE` | Yes | Token expiry (e.g., `30d`, `24h`) |
| `CLOUDINARY_CLOUD_NAME` | Yes | Cloudinary cloud name for file uploads |
| `CLOUDINARY_API_KEY` | Yes | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Yes | Cloudinary API secret |
| `NODE_ENV` | Yes | `development` or `production` |
| `CLIENT_URL` | No | Frontend URL for CORS (default: `*`) |

### API Base URL

```
http://localhost:5000/api
```

### Authentication

All protected endpoints require a JWT Bearer token in the `Authorization` header:

```
Authorization: Bearer <token>
```

Get a token by calling `POST /api/auth/login` with `{ email, password }`.

Two roles: `admin` and `student`. Admin has access to all management endpoints. Students can only access their own profile, attendance, fees, and batch data via `/api/students/my/*` routes.

### Folder Structure

```
server/
  src/
    config/
      db.js
      cloudinary.js
    controllers/
      authController.js
      leadController.js
      studentController.js
      courseController.js
      batchController.js
      facultyController.js
      attendanceController.js
      feeController.js
      dashboardController.js
    middleware/
      authMiddleware.js
      roleMiddleware.js
      uploadMiddleware.js
      errorMiddleware.js
    models/
      User.js | Lead.js | Student.js | Course.js | Batch.js
      Faculty.js | Attendance.js | FeeStructure.js
      Installment.js | Payment.js | Counter.js
    routes/
      authRoutes.js | leadRoutes.js | studentRoutes.js
      courseRoutes.js | batchRoutes.js | facultyRoutes.js
      attendanceRoutes.js | feeRoutes.js | dashboardRoutes.js
    utils/
      generateStudentId.js
      generateReceipt.js
      apiResponse.js
    validations/
      leadValidation.js
      studentValidation.js
      feeValidation.js
    jobs/
      markOverdueInstallments.js
  scripts/
    seedAdmin.js
  server.js
  .env.example
  package.json
```

### API Endpoints

#### Auth
| Method | Endpoint | Role | Description |
|--------|----------|------|-------------|
| POST | `/api/auth/login` | Public | Login (admin/student) |
| GET | `/api/auth/me` | Any | Get logged-in user profile |
| PUT | `/api/auth/change-password` | Any | Change password |

#### Leads
| Method | Endpoint | Role | Description |
|--------|----------|------|-------------|
| GET | `/api/leads` | Admin | List leads with filters |
| POST | `/api/leads` | Admin | Create lead |
| GET | `/api/leads/:id` | Admin | Get lead details |
| PUT | `/api/leads/:id` | Admin | Update lead |
| DELETE | `/api/leads/:id` | Admin | Delete unconverted lead |
| POST | `/api/leads/:id/followup` | Admin | Add follow-up |
| POST | `/api/leads/:id/demo` | Admin | Schedule demo |
| PATCH | `/api/leads/:id/demo/attended` | Admin | Mark demo attended |
| POST | `/api/leads/:id/convert` | Admin | Convert lead to student |

#### Students
| Method | Endpoint | Role | Description |
|--------|----------|------|-------------|
| GET | `/api/students/my/profile` | Student | Own profile |
| GET | `/api/students/my/attendance` | Student | Own attendance |
| GET | `/api/students/my/fees` | Student | Own fee data |
| GET | `/api/students/my/batch` | Student | Own batch info |
| GET | `/api/students/my/dashboard` | Student | Dashboard stats |
| GET | `/api/students` | Admin | List all students |
| GET | `/api/students/:id` | Admin | Get student details |
| PUT | `/api/students/:id` | Admin | Update student |
| PATCH | `/api/students/:id/status` | Admin | Change status |
| POST | `/api/students/:id/photo` | Admin | Upload photo |
| POST | `/api/students/:id/documents` | Admin | Upload document |
| GET | `/api/students/:id/attendance` | Admin | Attendance summary |

#### Courses
| Method | Endpoint | Role | Description |
|--------|----------|------|-------------|
| GET | `/api/courses` | Admin | List courses |
| POST | `/api/courses` | Admin | Create course |
| GET | `/api/courses/:id` | Admin | Get course details |
| PUT | `/api/courses/:id` | Admin | Update course |
| DELETE | `/api/courses/:id` | Admin | Archive course |

#### Batches
| Method | Endpoint | Role | Description |
|--------|----------|------|-------------|
| GET | `/api/batches` | Admin | List batches |
| POST | `/api/batches` | Admin | Create batch |
| GET | `/api/batches/:id` | Admin | Get batch details |
| PUT | `/api/batches/:id` | Admin | Update batch |
| DELETE | `/api/batches/:id` | Admin | Cancel batch |

#### Faculty
| Method | Endpoint | Role | Description |
|--------|----------|------|-------------|
| GET | `/api/faculty` | Admin | List faculty |
| POST | `/api/faculty` | Admin | Create faculty |
| GET | `/api/faculty/:id` | Admin | Get faculty details |
| PUT | `/api/faculty/:id` | Admin | Update faculty |
| PATCH | `/api/faculty/:id/status` | Admin | Toggle status |

#### Attendance
| Method | Endpoint | Role | Description |
|--------|----------|------|-------------|
| GET | `/api/attendance/student/:studentId` | Any | Student attendance |
| GET | `/api/attendance/batch/:batchId/sessions` | Admin | Batch sessions |
| GET | `/api/attendance/batch/:batchId/date/:date` | Admin | Session by date |
| POST | `/api/attendance/mark` | Admin | Mark attendance |
| GET | `/api/attendance/report` | Admin | Attendance report |
| GET | `/api/attendance/alerts` | Admin | Low attendance alerts |

#### Fees
| Method | Endpoint | Role | Description |
|--------|----------|------|-------------|
| GET | `/api/fees/student/:studentId` | Any | Student fee data |
| GET | `/api/fees/payment/:id/receipt` | Any | Download receipt |
| GET | `/api/fees/pending` | Admin | Pending installments |
| GET | `/api/fees/overdue` | Admin | Overdue installments |
| POST | `/api/fees/payment` | Admin | Record payment |
| GET | `/api/fees/revenue` | Admin | Revenue stats |

#### Dashboard
| Method | Endpoint | Role | Description |
|--------|----------|------|-------------|
| GET | `/api/dashboard/stats` | Admin | Dashboard stats |
| GET | `/api/dashboard/revenue-chart` | Admin | 6-month revenue chart |
| GET | `/api/dashboard/lead-sources` | Admin | Lead source breakdown |
| GET | `/api/dashboard/course-enrollment` | Admin | Course enrollment breakdown |
| GET | `/api/dashboard/today-followups` | Admin | Today's follow-up list |
