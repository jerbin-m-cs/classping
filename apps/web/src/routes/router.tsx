// src/routes/router.tsx
import { createBrowserRouter, Navigate } from 'react-router-dom';
import ProtectedRoute from './ProtectedRoute';
import Login from '../pages/auth/Login';
import Register from '../pages/auth/Register';
import AppLayout from '../layouts/AppLayout';
import Dashboard from '../pages/app/Dashboard';
import Subjects from '../pages/app/Subjects';
import Timetable from '../pages/app/Timetable';
import Notes from '../pages/app/Notes';
import Instructions from '../pages/app/Instructions';
import Reminders from '../pages/app/Reminders';
import Settings from '../pages/app/Settings';
import OcrUpload from '../pages/app/OcrUpload';

export const router = createBrowserRouter([
  { path: '/login', element: <Login /> },
  { path: '/register', element: <Register /> },
  {
    element: <ProtectedRoute />,
    children: [
      {
        element: <AppLayout />,
        children: [
          { path: '/', element: <Dashboard /> },
          { path: '/subjects', element: <Subjects /> },
          { path: '/timetable', element: <Timetable /> },
          { path: '/notes', element: <Notes /> },
          { path: '/instructions', element: <Instructions /> },
          { path: '/reminders', element: <Reminders /> },
          { path: '/settings', element: <Settings /> }, 
          { path: '/timetable/upload', element: <OcrUpload /> },
        ],
      },
    ],
  },
  { path: '*', element: <Navigate to="/" replace /> },
]);