import { useEffect } from 'react';
import { apiClient } from '../../lib/api';

export function SessionBootstrap() {
  useEffect(() => {
    void apiClient.ensureSession().catch(() => {});
  }, []);

  return null;
}
