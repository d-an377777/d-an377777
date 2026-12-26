# Google sync activation
Set these Production environment variables in Vercel (do not commit the secret values):
- AURORA_GOOGLE_CLIENT_ID
- AURORA_GOOGLE_CLIENT_SECRET
- AURORA_GOOGLE_SYNC_SECRET (random 32 bytes or more, base64url; keep stable—rotating changes encrypted backup identity)
Create a Google Auth Platform Web application OAuth client. Authorized redirect URI: https://dochanh-taupe.vercel.app/api/google-sync?action=callback
Use scope openid email. Existing code-based sync remains supported. No Google Drive permission is requested.
After deployment, verify session, sign-in, migrate on the device with existing local data, confirm upload, then sign in to same account on second device and select remote data. No deletion of legacy backup occurs.
