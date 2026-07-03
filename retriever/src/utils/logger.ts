export enum ServiceName {
  RETRIEVER = 'RETRIEVER',
  BACKEND = 'BACKEND',
  PODCAST = 'PODCAST'
}

export const log = (service: ServiceName, tag: string, message: string) => {
  const now = new Date();
  const dateStr = now.toISOString().split('T')[0];
  const timeStr = now.toTimeString().split(' ')[0];
  
  console.log(`${dateStr} - ${timeStr} - ${service} - ${tag} - ${message}`);
};
