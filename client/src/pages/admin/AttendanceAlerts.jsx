import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AttendanceAlertsModal from './AttendanceAlertsModal';

export default function AttendanceAlertsPage() {
  const [isOpen, setIsOpen] = useState(true);
  const navigate = useNavigate();

  const handleClose = () => {
    setIsOpen(false);
    navigate('/admin/attendance');
  };

  return <AttendanceAlertsModal isOpen={isOpen} onClose={handleClose} />;
}
