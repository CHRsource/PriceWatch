export class HealthStatusEntity {
    status: 'ok' | 'error';
    details?: Record<string, any>;
  }