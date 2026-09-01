# Bitly Clone

A small URL shortening project inspired by Bitly, designed to generate short links and track basic analytics for each link.

## Project Description

This project aims to build a simple URL-shortening system with a modern frontend and a backend API responsible for creating short links and displaying basic statistics.

Key features planned for the project:
- Create a short URL from a full URL
- Redirect users to the original destination
- Track the number of visits for each shortened link
- Provide a simple and clean analytics dashboard

## Tech Stack

### Frontend
- Next.js 14
- React
- TypeScript
- CSS Modules / Global CSS

### Backend
- Node.js
- Express
- REST API

### Project Structure
- frontend/: Main user interface
- backend/: Server and API logic
- README.md: Project documentation

## Local Setup

### 1) Clone the project

git clone https://github.com/MAMADO27/bitly-clone.git
cd bitly-clone

### 2) Run the Frontend

cd frontend
npm install
npm run dev

Once started, the app will typically be available at:
http://localhost:3000

### 3) Run the Backend

cd backend
npm install
npm run dev

> The exact command may depend on the files added inside the backend folder. This will be updated once the backend package configuration is finalized.

## Environment Variables

You may need variables such as:
- PORT
- DATABASE_URL
- NEXT_PUBLIC_API_URL

Since this project is still in the early stage of development, these values can be added later when the backend is fully implemented.

## Notes

This README was created as a basic project overview and will be updated later with more details such as:
- API endpoints
- Database structure
- UI screens
- Deployment steps
- Development conventions

