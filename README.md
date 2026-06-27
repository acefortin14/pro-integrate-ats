# Pro Integrate Applicant Tracking System

This is a working browser-based ATS prototype for Pro Integrate.

## How to open

1. Extract the ZIP file.
2. Open `index.html` in Google Chrome or Microsoft Edge.
3. Log in using one of the demo accounts below.

## Demo accounts

| View | Email | Password |
|---|---|---|
| Admin | admin@prointegrate.net | admin123 |
| Recruitment Manager | manager@prointegrate.net | manager123 |
| Sales & Operations | salesops@prointegrate.net | sales123 |
| Recruiter | recruiter@prointegrate.net | recruiter123 |

## Included modules

- Executive Module: visible to all roles.
- Candidate Database: visible to all roles; add candidates, attach CV, move candidate stages, duplicate flagging.
- Client Requirements & JD: add client requirements and attach JD files.
- Recruiter Performance: endorsement, interview, offer, hire, duplicate, and revenue scorecard.
- Sales Forecast & Actual Revenue: forecasted revenue, actual revenue, revenue gap, and attainment.
- Admin Control: user creation, client creation, delete client data, export/import backup, reset demo data.

## Important note about attachments

This prototype stores data in the browser using localStorage. Small CV/JD files can be attached and saved as Base64. For production use, connect the system to Supabase/PostgreSQL and use Supabase Storage, OneDrive, Google Drive, or another secure file storage service.

## Recommended production setup

- Frontend: Vercel or Netlify
- Database: Supabase PostgreSQL
- File Storage: Supabase Storage bucket for CV and JD files
- Authentication: Supabase Auth or company SSO
- Access control: role-based permissions for Admin, Recruitment Manager, Sales & Operations, and Recruiter

A starter database schema is included in `supabase_schema.sql`.
