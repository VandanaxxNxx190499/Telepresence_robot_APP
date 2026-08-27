import { OperatorDashboard } from '../components/layout/OperatorDashboard.jsx';
import { DEFAULT_ROOM_ID } from '../utils/constants.js';
import { RobotProvider } from '../context/RobotContext.jsx';

function getRoomFromUrl() {
  const params = new URLSearchParams(window.location.search);
  return params.get('room') || DEFAULT_ROOM_ID;
}

export function OperatorPage() {
  return (
    <RobotProvider enabled>
      <OperatorDashboard roomId={getRoomFromUrl()} />
    </RobotProvider>
  );
}
