# roarinsight-backend
Set-Location 'C:\Users\RoarInsight\Documents\My Profile Site\roarinsight-backend'; $env:PORT = '3000'; npm run start:dev

# roarinsight-frontend
Set-Location 'C:\Users\RoarInsight\Documents\My Profile Site\roarinsight-frontend'; $env:NEXT_PUBLIC_ROARINSIGHT_API_URL = 'http://localhost:3000/api/v1'; corepack pnpm@10 exec next dev --port 3002