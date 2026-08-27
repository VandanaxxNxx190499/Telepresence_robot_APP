import { ViewerDashboard } from '../components/layout/ViewerDashboard.jsx';
import { DEFAULT_ROOM_ID } from '../utils/constants.js';

function getRoomFromUrl() {
  const params = new URLSearchParams(window.location.search);
  return params.get('room') || DEFAULT_ROOM_ID;
}

export function ViewerPage() {
  return <ViewerDashboard roomId={getRoomFromUrl()} />;
}
