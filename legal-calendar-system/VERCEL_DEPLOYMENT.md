# Vercel Deployment Guide for Advocate Box

This guide will help you deploy your legal case management system to Vercel.

## Prerequisites

- Vercel account (free): https://vercel.com/signup
- Your project files (already prepared)
- Environment variables ready

## Step 1: Create Vercel Account

1. Go to https://vercel.com/signup
2. Sign up with:
   - GitHub (recommended)
   - GitLab
   - Bitbucket
   - Or email

**Cost: FREE** (Hobby plan is sufficient)

## Step 2: Install Vercel CLI

Open your terminal and run:

```bash
npm install -g vercel
```

Or if you prefer pnpm:

```bash
pnpm add -g vercel
```

## Step 3: Prepare Your Project

You already have the project backup. Extract it if you haven't:

```bash
tar -xzf legal-calendar-system-backup.tar.gz
cd legal-calendar-system
```

## Step 4: Login to Vercel

```bash
vercel login
```

Follow the prompts to authenticate.

## Step 5: Deploy

From your project directory:

```bash
vercel
```

The CLI will ask you several questions:

### Question 1: "Set up and deploy?"
**Answer:** `Y` (Yes)

### Question 2: "Which scope?"
**Answer:** Select your account name

### Question 3: "Link to existing project?"
**Answer:** `N` (No, it's a new project)

### Question 4: "What's your project's name?"
**Answer:** `advocate-box` (or any name you prefer)

### Question 5: "In which directory is your code located?"
**Answer:** `./` (press Enter)

### Question 6: "Want to override the settings?"
**Answer:** `N` (No)

Vercel will now:
- Upload your code
- Install dependencies
- Build the project
- Deploy it

**This takes 2-5 minutes.**

## Step 6: Configure Environment Variables

After first deployment, you need to add your environment variables:

### Option A: Via Vercel Dashboard (Easier)

1. Go to https://vercel.com/dashboard
2. Click on your project (`advocate-box`)
3. Go to **Settings** → **Environment Variables**
4. Add each variable:

```
DATABASE_URL=your-database-url
JWT_SECRET=your-jwt-secret
OAUTH_SERVER_URL=https://api.manus.im
VITE_OAUTH_PORTAL_URL=https://oauth.manus.im
VITE_APP_ID=your-manus-app-id
OWNER_OPEN_ID=your-owner-openid
OWNER_NAME=Your Name
BUILT_IN_FORGE_API_URL=https://forge.manus.ai
BUILT_IN_FORGE_API_KEY=your-forge-api-key
VITE_APP_TITLE=Advocate Box
VITE_APP_LOGO=/logo.png
```

5. Click **Save**
6. Redeploy: `vercel --prod`

### Option B: Via CLI (Faster)

```bash
vercel env add DATABASE_URL
# Paste your database URL when prompted

vercel env add JWT_SECRET
# Paste your JWT secret when prompted

# Repeat for all variables...
```

Then redeploy:

```bash
vercel --prod
```

## Step 7: Production Deployment

After testing, deploy to production:

```bash
vercel --prod
```

Your site will be live at:
- `https://advocate-box.vercel.app`
- Or your custom domain (see Step 8)

## Step 8: Add Custom Domain (Optional)

### If you own advocatebox.com:

1. Go to Vercel Dashboard → Your Project
2. Click **Settings** → **Domains**
3. Click **Add Domain**
4. Enter: `advocatebox.com`
5. Follow DNS configuration instructions
6. Add these records to your domain registrar:

```
Type: A
Name: @
Value: 76.76.21.21

Type: CNAME
Name: www
Value: cname.vercel-dns.com
```

7. Wait 5-60 minutes for DNS propagation
8. Done! Your site will be at `https://advocatebox.com`

## Step 9: Verify Deployment

Check these things work:

- ✅ Homepage loads
- ✅ Login works
- ✅ Dashboard displays
- ✅ Can create clients/cases
- ✅ Document upload works
- ✅ No "Made with Manus" badge (clean branding!)

## Updating Your Site

Whenever you make changes:

```bash
# Make your changes in Manus
# Download updated files
# Extract to your local project folder

# Then deploy:
vercel --prod
```

**Takes 30 seconds to update.**

## Troubleshooting

### Build Fails

```bash
# Check build logs
vercel logs

# Try local build first
pnpm build
```

### Environment Variables Not Working

```bash
# List all env vars
vercel env ls

# Pull env vars locally for testing
vercel env pull
```

### Database Connection Issues

- Verify `DATABASE_URL` is correct
- Ensure database allows connections from Vercel IPs
- Check firewall rules

### OAuth Not Working

- Update OAuth callback URL in Manus settings
- Add Vercel domain to allowed origins
- Verify `VITE_APP_ID` matches your Manus app

## Cost Breakdown

### Vercel Hobby Plan (FREE)
- ✅ Unlimited projects
- ✅ 100GB bandwidth/month
- ✅ Automatic SSL
- ✅ Global CDN
- ✅ Unlimited deployments

**Your usage:** Likely stays FREE forever

### If You Exceed Free Tier
- Pro Plan: $20/month
- Includes 1TB bandwidth
- Priority support

**Estimate:** You'll stay on FREE plan for years

## Support

### Vercel Issues
- Documentation: https://vercel.com/docs
- Support: https://vercel.com/support

### Application Issues
- Contact your development team
- Check application logs in Vercel dashboard

## Comparison: Before vs After

### Before (Manus)
- ❌ Checkpoint errors
- ❌ "Made with Manus" badge
- ⚠️ Publish issues
- ⚠️ Limited control

### After (Vercel)
- ✅ Reliable deployments
- ✅ Clean branding (no badges)
- ✅ Fast updates (30 seconds)
- ✅ Professional infrastructure
- ✅ Trusted by Fortune 500

## Next Steps

1. ✅ Deploy to Vercel (follow steps above)
2. ✅ Test everything works
3. ✅ Add custom domain (optional)
4. ✅ Share link with clients
5. ✅ Continue development in Manus
6. ✅ Deploy updates as needed

## Quick Reference Commands

```bash
# Login
vercel login

# Deploy to preview
vercel

# Deploy to production
vercel --prod

# View logs
vercel logs

# List deployments
vercel ls

# Remove deployment
vercel rm [deployment-url]
```

## Need Help?

If you get stuck:
1. Check Vercel documentation
2. Review error messages in terminal
3. Check Vercel dashboard logs
4. Contact me (AI assistant) for guidance

Good luck with your deployment! 🚀
