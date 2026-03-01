# ShababPay - Financial Management Web Application

A comprehensive web application for financial management designed for students and young adults under 25, featuring both Standard Mode and Strict Mode (Behavioral Commitment System).

## Features

### Phase One: Standard Mode

1. **Spending Tracking**
   - Track daily and weekly spending
   - Categorize transactions (Food, Shopping, Transport, etc.)
   - View transaction history with filters (Today, This Week, This Month)

2. **Budget Management**
   - Set weekly or monthly budgets
   - Visual progress tracking with progress bars
   - Real-time budget remaining calculations

3. **Saving Goals**
   - Create multiple saving goals (e.g., laptop, school materials)
   - Track progress toward each goal
   - Set target dates and amounts

4. **Financial Lessons**
   - Needs vs Wants
   - Savings Basics
   - Financial Planning
   - Responsible Spending

5. **Quizzes & Challenges**
   - Interactive quizzes to test knowledge
   - Challenges with point rewards
   - Track completion and scores

6. **Badges & Rewards**
   - Earn badges for achievements
   - Level up system (1 point = 1 level per 100 points)
   - Gamification to keep users motivated

7. **Monthly Reports**
   - Spending summaries
   - Average daily spending
   - Behavior insights
   - Category breakdowns

8. **Smart Reminders**
   - Budget warnings (80% and 100% thresholds)
   - Goal deadline reminders
   - Daily spending tracking reminders
   - Strict Mode countdown reminders

### Phase Two: Strict Mode (Behavioral Commitment System)

**What is Strict Mode?**
Strict Mode is an optional behavioral commitment system designed to help users build financial discipline through a physical commitment card simulation.

**How It Works:**

1. **Activation**
   - User selects commitment period (7, 14, or 20 days)
   - Simulates tapping a physical commitment card
   - System locks for the selected period

2. **During Strict Mode:**
   - Budgets cannot be modified
   - All transactions require "card confirmation" (simulated)
   - No editing or deleting transactions
   - System cannot be exited

3. **Consequences:**
   - If budget is exceeded: All progress resets (Level 1, 0 points, badges cleared)
   - If successful: Earn "Discipline Badge" and bonus points

4. **Why Physical Card Simulation?**
   - Creates tangible sense of commitment
   - Psychological barrier before modifying decisions
   - Stronger accountability mechanism
   - Reduces self-manipulation

## Getting Started

1. Open `index.html` in your web browser to view the homepage
2. Click "Get Started Free" or "Start Using Web App" to access the dashboard
3. Start by setting a budget and recording your first transaction

## File Structure

```
shababPay project/
├── index.html          # Homepage
├── dashboard.html      # Main application dashboard
├── style.css          # Homepage styles
├── dashboard.css      # Dashboard styles
├── script.js          # Homepage JavaScript
├── dashboard.js       # Dashboard functionality
└── README.md          # This file
```

## Usage Guide

### Standard Mode Workflow

1. **Set Your Budget**
   - Go to "Budget Plans" section
   - Click "Set Budget"
   - Enter your weekly/monthly budget amount

2. **Track Spending**
   - Go to "Track Spending" section
   - Click "+ Add Transaction"
   - Enter amount, description, category, and date
   - Save transaction

3. **Set Goals**
   - Go to "Saving Goals" section
   - Click "+ New Goal"
   - Enter goal name, target amount, and date
   - Track your progress

4. **Learn & Earn**
   - Complete financial lessons in "Financial Lessons"
   - Take quizzes in "Quizzes & Challenges"
   - Earn badges and level up

### Strict Mode Workflow

1. **Activate Strict Mode**
   - Go to "Strict Mode" section
   - Select commitment period (7, 14, or 20 days)
   - Click "Simulate Card Tap" to activate
   - Confirm activation

2. **During Strict Mode**
   - Budget is locked (cannot be modified)
   - When adding transactions, click "Confirm with Card" first
   - Monitor your spending carefully
   - Stay within budget to avoid progress reset

3. **Completion**
   - If successful: Earn Discipline Badge and bonus points
   - If budget exceeded: Progress resets to Level 1

## Data Storage

All data is stored locally in your browser using localStorage. This means:
- Your data persists between sessions
- Data is private to your browser
- Clearing browser data will reset the application

## Browser Compatibility

Works best on modern browsers:
- Chrome (recommended)
- Firefox
- Edge
- Safari

## Color Scheme

- Primary: Blue (#007bff)
- Secondary: Light Blue (#e3f2fd)
- Accent: White (#ffffff)
- Text: Dark Blue (#003366)

## Future Enhancements

Potential features for future versions:
- Cloud sync across devices
- Export reports to PDF
- More badge types
- Social features (share achievements)
- Integration with banking APIs
- Mobile app version

## Support

For questions or issues, please refer to the application's help sections or contact support.

---

**Note:** This is a web-based version of the ShababPay mobile application concept. The Strict Mode card simulation mimics the physical commitment card system described in the requirements.
