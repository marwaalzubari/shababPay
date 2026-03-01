// ShababPay Chatbot
class ShababPayChatbot {
    constructor() {
        this.isOpen = false;
        this.messages = [];
        this.initializeChatbot();
        this.loadChatHistory();
    }

    getAppData() {
        if (typeof window !== 'undefined' && window.appState) return window.appState;
        try {
            const s = localStorage.getItem('shababPayData');
            return s ? JSON.parse(s) : null;
        } catch (e) { return null; }
    }

    initializeChatbot() {
        // Create chatbot HTML structure
        const chatbotHTML = `
            <div id="chatbotContainer" class="chatbot-container">
                <div class="chatbot-header" onclick="chatbot.toggleChat()">
                    <div class="chatbot-header-content">
                        <div class="chatbot-avatar">💬</div>
                        <div class="chatbot-info">
                            <h3>shababPay Assistant</h3>
                            <p class="chatbot-status">Online</p>
                        </div>
                    </div>
                    <button class="chatbot-toggle" id="chatbotToggle">−</button>
                </div>
                <div class="chatbot-body" id="chatbotBody">
                    <div class="chatbot-messages" id="chatbotMessages">
                        <div class="chatbot-welcome">
                            <div class="welcome-icon">👋</div>
                            <h3>Hello! I'm shababPay</h3>
                            <p>Your personal financial assistant! I'm here to help you with:</p>
                            <ul>
                                <li>💰 Saving money tips</li>
                                <li>📊 Budget advice</li>
                                <li>🎯 Goal setting help</li>
                                <li>💡 Financial tips</li>
                                <li>❓ Answering your questions</li>
                            </ul>
                            <p>Ask me anything about managing your money!</p>
                        </div>
                    </div>
                    <div class="chatbot-input-container">
                        <input type="text" id="chatbotInput" class="chatbot-input" placeholder="Ask me about saving money..." />
                        <button class="chatbot-send" onclick="chatbot.sendMessage()">Send</button>
                    </div>
                </div>
            </div>
            <button class="chatbot-button" id="chatbotButton" onclick="chatbot.toggleChat()">
                <span class="chatbot-button-icon">💬</span>
                <span class="chatbot-button-text">Chat with shababPay</span>
            </button>
        `;

        document.body.insertAdjacentHTML('beforeend', chatbotHTML);

        // Add enter key support
        document.getElementById('chatbotInput').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.sendMessage();
            }
        });

        // Add welcome message
        this.addWelcomeMessage();
    }

    toggleChat() {
        this.isOpen = !this.isOpen;
        const container = document.getElementById('chatbotContainer');
        const button = document.getElementById('chatbotButton');
        
        if (this.isOpen) {
            container.classList.add('open');
            button.style.display = 'none';
            document.getElementById('chatbotInput').focus();
        } else {
            container.classList.remove('open');
            button.style.display = 'flex';
        }
    }

    addWelcomeMessage() {
        // Only add welcome message if no chat history exists
        if (this.messages.length === 0) {
            setTimeout(() => {
                this.addBotMessage("Hi there! 👋 I'm here to help you manage your money better. What would you like to know?");
            }, 500);
        }
    }

    sendMessage() {
        const input = document.getElementById('chatbotInput');
        const userMessage = input.value.trim();

        if (!userMessage) return;

        // Add user message
        this.addUserMessage(userMessage);
        input.value = '';

        // Show typing indicator
        this.showTypingIndicator();

        // Get bot response
        setTimeout(() => {
            this.hideTypingIndicator();
            const response = this.getResponse(userMessage);
            this.addBotMessage(response);
        }, 1000 + Math.random() * 1000); // Simulate thinking time
    }

    addUserMessage(message, saveToHistory = true) {
        if (saveToHistory) {
            this.messages.push({ type: 'user', message, timestamp: new Date() });
        }
        const messagesContainer = document.getElementById('chatbotMessages');
        if (!messagesContainer) return;
        
        // Hide welcome message if visible
        const welcomeDiv = messagesContainer.querySelector('.chatbot-welcome');
        if (welcomeDiv) {
            welcomeDiv.style.display = 'none';
        }
        
        const messageDiv = document.createElement('div');
        messageDiv.className = 'message user-message';
        messageDiv.innerHTML = `
            <div class="message-content">${this.escapeHtml(message)}</div>
            <div class="message-time">${this.getTimeString()}</div>
        `;
        messagesContainer.appendChild(messageDiv);
        this.scrollToBottom();
        if (saveToHistory) {
            this.saveChatHistory();
        }
    }

    addBotMessage(message, saveToHistory = true) {
        if (saveToHistory) {
            this.messages.push({ type: 'bot', message, timestamp: new Date() });
        }
        const messagesContainer = document.getElementById('chatbotMessages');
        if (!messagesContainer) return;
        
        // Hide welcome message if visible
        const welcomeDiv = messagesContainer.querySelector('.chatbot-welcome');
        if (welcomeDiv) {
            welcomeDiv.style.display = 'none';
        }
        
        const messageDiv = document.createElement('div');
        messageDiv.className = 'message bot-message';
        messageDiv.innerHTML = `
            <div class="bot-avatar">💬</div>
            <div class="message-wrapper">
                <div class="message-content">${message}</div>
                <div class="message-time">${this.getTimeString()}</div>
            </div>
        `;
        messagesContainer.appendChild(messageDiv);
        this.scrollToBottom();
        if (saveToHistory) {
            this.saveChatHistory();
        }
    }

    showTypingIndicator() {
        const messagesContainer = document.getElementById('chatbotMessages');
        const typingDiv = document.createElement('div');
        typingDiv.className = 'message bot-message typing-indicator';
        typingDiv.id = 'typingIndicator';
        typingDiv.innerHTML = `
            <div class="bot-avatar">💬</div>
            <div class="message-wrapper">
                <div class="typing-dots">
                    <span></span>
                    <span></span>
                    <span></span>
                </div>
            </div>
        `;
        messagesContainer.appendChild(typingDiv);
        this.scrollToBottom();
    }

    hideTypingIndicator() {
        const indicator = document.getElementById('typingIndicator');
        if (indicator) {
            indicator.remove();
        }
    }

    getResponse(userMessage) {
        const message = userMessage.toLowerCase();
        
        // Greetings
        if (this.matches(message, ['hi', 'hello', 'hey', 'good morning', 'good afternoon', 'good evening'])) {
            return "Hello! 👋 I'm shababPay, your financial assistant! How can I help you today?";
        }

        // Saving money questions
        if (this.matches(message, ['how to save', 'save money', 'saving tips', 'save more', 'saving advice'])) {
            return `Great question! Here are my top saving tips for students: 💰

1. **Start Small**: Even saving 10-20 BD per week adds up quickly!
2. **Pay Yourself First**: Set aside savings before spending on wants
3. **Track Everything**: Use ShababPay to see where your money goes
4. **Set Clear Goals**: Having a specific goal (like a laptop) keeps you motivated
5. **Avoid Impulse Buys**: Wait 24 hours before buying non-essentials
6. **Use the 50-30-20 Rule**: 50% needs, 30% wants, 20% savings

Want to know more about any of these?`;
        }

        // Budget questions
        if (this.matches(message, ['budget', 'how to budget', 'create budget', 'budgeting', 'set budget'])) {
            const data = this.getAppData();
            let budgetInfo = '';
            
            if (data) {
                try {
                    if (data.budget && data.budget.amount > 0) {
                        const totalSpent = (data.transactions || []).reduce((s, t) => s + parseFloat(t.amount || 0), 0);
                        const remaining = Math.max(0, data.budget.amount - totalSpent);
                        const percentage = (totalSpent / data.budget.amount) * 100;
                        
                        budgetInfo = `\n\n**Your Current Budget:**\n• Budget: ${data.budget.amount.toFixed(2)} BD\n• Total spent: ${totalSpent.toFixed(2)} BD\n• Remaining: ${remaining.toFixed(2)} BD\n• Usage: ${percentage.toFixed(1)}%\n\n`;
                        
                        if (percentage >= 80) {
                            budgetInfo += `⚠️ You've used ${percentage.toFixed(0)}% of your budget! Be careful with spending.\n\n`;
                        }
                    }
                } catch (e) {
                    console.error('Error reading budget data:', e);
                }
            }
            
            return `Budgeting is key to financial success! Here's how: 📊

**Step 1**: Calculate your total income (allowance + part-time job)

**Step 2**: Use the 50-30-20 rule:
• 50% for Needs (food, transport, essentials)
• 30% for Wants (entertainment, hobbies)
• 20% for Savings and goals

**Step 3**: Set your budget in ShababPay and track your spending

**Step 4**: Review weekly and adjust as needed${budgetInfo}Try setting a budget in the "Budget Plans" section! Need help calculating yours?`;
        }

        // Budget plan creation / organization
        if (this.matches(message, ['help me create budget', 'organize my budget', 'budget plan', 'set up budget', 'create budget plan', 'organize budget'])) {
            return `I can help you create and organize your budget plan! 📋

**To set your budget in ShababPay:**
1. Go to **Budget Plans** in the dashboard (or complete the first-step setup if you haven’t yet).
2. Enter your **total budget** (e.g. 200 BD) and choose Monthly or Weekly.
3. Use the **50/30/20 suggestion**: Needs 50%, Wants 30%, Savings 20%. You can edit each category and amount.
4. Click **Confirm** to save. You can change it anytime from Budget Plans (unless Strict Mode is on).

**Tips:** Keep Needs for essentials (food, transport, basics), Wants for fun, and Savings for goals. Need help deciding how much to put in each? Ask me "how much should I save?" or "what’s the 50/30/20 rule?".`;
        }

        // Spending behavior
        if (this.matches(message, ['spending behavior', 'my spending', 'where does my money go', 'understand my spending', 'spending habits', 'spending pattern'])) {
            const data = this.getAppData();
            if (data && data.transactions && data.transactions.length > 0) {
                const byCat = {};
                data.transactions.forEach(t => {
                    const c = t.category || 'other';
                    byCat[c] = (byCat[c] || 0) + parseFloat(t.amount || 0);
                });
                const top = Object.entries(byCat).sort((a, b) => b[1] - a[1]).slice(0, 3);
                let summary = '**Your spending by category:**\n';
                top.forEach(([cat, amt]) => { summary += `• ${cat}: ${amt.toFixed(1)} BD\n`; });
                const total = data.transactions.reduce((s, t) => s + parseFloat(t.amount || 0), 0);
                summary += `\n**Total spent:** ${total.toFixed(1)} BD. Check the **Reports** section for charts and more details.`;
                return summary;
            }
            return "You don’t have any transactions yet. Start by adding spending in **Track Spending**. Once you have some data, I can help you understand where your money goes. You can also use the **Reports** section for charts and summaries.";
        }

        // Financial decisions
        if (this.matches(message, ['financial decision', 'should i buy', 'can i afford', 'help me decide', 'money decision', 'financial advice', 'what should i do with my money'])) {
            return `Here’s a simple way to make financial decisions: 💡

**Before you spend:**
1. **Need vs want?** If it’s a want, wait 24 hours before buying.
2. **Does it fit your budget?** Check your remaining budget in the dashboard.
3. **Will it slow your goals?** If you’re saving for something, see how this purchase affects that.
4. **Can you pay without borrowing?** Avoid spending money you don’t have.

**Quick rule:** 50% Needs, 30% Wants, 20% Savings. If you’re not sure, say "help me with my budget" and I’ll guide you through your budget plan.`;
        }

        // Needs vs wants
        if (this.matches(message, ['needs', 'wants', 'needs vs wants', 'difference', 'what is need', 'what is want'])) {
            return `Understanding needs vs wants is crucial! 🛒

**NEEDS** are essential for survival:
• Food and water
• Shelter (rent, utilities)
• Basic clothing
• Healthcare
• Education (tuition, books)
• Transportation to school/work

**WANTS** enhance your life but aren't essential:
• Entertainment (movies, games)
• Designer clothes
• Latest gadgets
• Eating out
• Hobbies

**Tip**: Always cover needs first, then allocate money for wants. Check out the "Financial Lessons" section for more details!`;
        }

        // Goals
        if (this.matches(message, ['goal', 'goals', 'saving goal', 'set goal', 'how to set goal'])) {
            const data = this.getAppData();
            let goalsInfo = '';
            
            if (data) {
                try {
                    if (data.goals && data.goals.length > 0) {
                        const activeGoals = data.goals.filter(g => !g.completed);
                        goalsInfo = `\n\n**Your Active Goals:** ${activeGoals.length}\n`;
                        activeGoals.slice(0, 3).forEach(goal => {
                            const progress = (goal.currentAmount / goal.targetAmount) * 100;
                            goalsInfo += `• ${goal.name}: ${progress.toFixed(1)}% complete\n`;
                        });
                        goalsInfo += '\n';
                    }
                } catch (e) {
                    console.error('Error reading goals data:', e);
                }
            }
            
            return `Setting goals helps you stay motivated! 🎯

**How to set a good saving goal:**

1. **Be Specific**: "Save 500 BD for a laptop" not just "save money"
2. **Set a Deadline**: Give yourself a realistic timeframe
3. **Break it Down**: If you need 500 BD in 10 weeks, save 50 BD/week
4. **Track Progress**: Use ShababPay's goal tracker
5. **Celebrate Milestones**: Reward yourself at 25%, 50%, 75%

**Example**: "I want to save 300 BD for a new phone by December 1st"${goalsInfo}Go to "Saving Goals" in your dashboard to create one!`;
        }

        // Spending questions
        if (this.matches(message, ['spending', 'overspending', 'spend too much', 'control spending', 'reduce spending'])) {
            return `Here's how to control your spending: 💸

**Before You Buy:**
• Ask: "Is this a need or want?"
• Wait 24 hours for non-essentials
• Check if it fits your budget
• Compare prices

**Smart Strategies:**
• Use cash for discretionary spending (you feel it more)
• Set spending limits per category
• Look for student discounts
• Buy quality items that last
• Consider second-hand options

**Track Everything**: Record every expense in ShababPay - awareness is the first step!

Are you tracking your spending regularly?`;
        }

        // Strict Mode
        if (this.matches(message, ['strict mode', 'strict', 'commitment', 'discipline', 'challenge'])) {
            return `Strict Mode is a powerful tool for building discipline! 🔒

**What is Strict Mode?**
It's a commitment system where you lock your budget for 7, 14, or 20 days.

**During Strict Mode:**
• Budget cannot be changed
• All transactions need card confirmation
• No editing transactions
• If you exceed budget → progress resets

**Why use it?**
• Builds real financial discipline
• Creates accountability
• Prevents self-manipulation
• Rewards success with badges

**Ready for the challenge?** Go to "Strict Mode" section and select your commitment period!

Remember: It's about building habits, not punishment.`;
        }

        // Financial planning
        if (this.matches(message, ['plan', 'planning', 'financial plan', 'how to plan'])) {
            return `Financial planning sets you up for success! 📅

**5 Steps to Financial Planning:**

1. **Know Your Income**: Total all sources (allowance, job, etc.)
2. **Track Expenses**: Record everything for at least one month
3. **Create Budget**: Allocate money to categories
4. **Set Goals**: Define what you're saving for
5. **Review Weekly**: Check progress and adjust

**Pro Tip**: Use ShababPay's monthly reports to see your spending patterns!

Start by tracking your expenses - knowledge is power! 💪`;
        }

        // Emergency/urgent
        if (this.matches(message, ['emergency', 'urgent', 'help', 'problem', 'stuck', 'trouble'])) {
            return `I'm here to help! 🆘

**If you're overspending:**
• Review your last month's expenses
• Identify unnecessary purchases
• Set stricter limits
• Consider Strict Mode for accountability

**If you're struggling to save:**
• Start with just 10 BD/week
• Automate savings (set aside first)
• Find ways to earn more (part-time job)
• Reduce wants spending

**If you're confused:**
• Complete the Financial Lessons
• Take the quizzes to test knowledge
• Set small, achievable goals first

What specific challenge are you facing? I'm here to help! 💙`;
        }

        // Motivation
        if (this.matches(message, ['motivate', 'motivation', 'encourage', 'inspired', 'feeling down'])) {
            return `You've got this! 💪✨

**Remember:**
• Every small step counts - even 5 BD saved is progress!
• You're building skills that last a lifetime
• Many successful people started exactly where you are
• Consistency beats perfection

**You're already ahead** by using ShababPay and asking for help!

**Quick wins:**
• Complete a lesson → earn points
• Set a small goal → feel accomplished
• Track spending for a week → gain awareness

Keep going! I believe in you! 🌟`;
        }

        // App features
        if (this.matches(message, ['features', 'what can you do', 'help me', 'what do you do', 'capabilities'])) {
            return `I can help you with: 🚀

**Financial Advice:**
• Saving strategies
• Budgeting tips
• Goal setting
• Spending control

**ShababPay Features:**
• Track spending
• Set budgets
• Create saving goals
• Learn financial lessons
• Earn badges and rewards
• Use Strict Mode for discipline

**Just Ask:**
• "How do I save money?"
• "What's a good budget?"
• "Help me set a goal"
• "I'm overspending, what do I do?"

What would you like to know? 😊`;
        }

        // Badges/points
        if (this.matches(message, ['badge', 'badges', 'points', 'level', 'reward', 'achievement'])) {
            return `Earn badges and level up! 🏆

**How to earn badges:**
• First Transaction → First Step badge
• Set Budget → Budget Master badge
• Create Goal → Goal Getter badge
• Complete Strict Mode → Discipline Badge
• Finish all lessons → Student badge
• Perfect quiz scores → Quiz Master badge

**Leveling Up:**
• Earn points for actions
• Level up every 100 points
• Higher levels = more achievements!

**Check your progress** in the "Badges & Rewards" section!

Keep going to unlock them all! 🎯`;
        }

        // Check spending patterns and provide personalized advice
        if (this.matches(message, ['my spending', 'my expenses', 'how am i doing', 'am i spending too much', 'spending too much'])) {
            const data = this.getAppData();
            if (data) {
                try {
                    const transactions = data.transactions || [];
                    
                    if (transactions.length === 0) {
                        return "You haven't recorded any transactions yet! 📝\n\nStart tracking your spending to get personalized advice. Go to 'Track Spending' and add your first transaction!";
                    }
                    
                    const weeklySpent = this.calculateWeeklySpent(transactions);
                    const budget = data.budget?.amount || 0;
                    
                    let advice = `Here's your spending overview: 📊\n\n`;
                    advice += `**This Week:** ${weeklySpent.toFixed(2)} BD spent\n`;
                    
                    if (budget > 0) {
                        const remaining = budget - weeklySpent;
                        const percentage = (weeklySpent / budget) * 100;
                        advice += `**Budget:** ${budget.toFixed(2)} BD\n`;
                        advice += `**Remaining:** ${remaining.toFixed(2)} BD\n`;
                        advice += `**Usage:** ${percentage.toFixed(1)}%\n\n`;
                        
                        if (percentage >= 100) {
                            advice += `⚠️ You've exceeded your budget! Consider:\n• Reviewing unnecessary expenses\n• Reducing wants spending\n• Using Strict Mode for accountability\n`;
                        } else if (percentage >= 80) {
                            advice += `⚠️ You're close to your limit! Be careful with spending this week.\n`;
                        } else {
                            advice += `✅ Great job staying within budget! Keep it up!\n`;
                        }
                    } else {
                        advice += `💡 Tip: Set a budget to track your progress better!\n`;
                    }
                    
                    // Category breakdown
                    const categorySpending = {};
                    transactions.forEach(t => {
                        categorySpending[t.category] = (categorySpending[t.category] || 0) + parseFloat(t.amount);
                    });
                    
                    const topCategory = Object.entries(categorySpending).sort((a, b) => b[1] - a[1])[0];
                    if (topCategory) {
                        advice += `\n**Top Category:** ${topCategory[0]} (${topCategory[1].toFixed(2)} BD)`;
                    }
                    
                    return advice;
                } catch (e) {
                    console.error('Error analyzing spending:', e);
                }
            }
            
            return "I'd love to analyze your spending! 📊\n\nMake sure you're tracking your expenses in ShababPay, then ask me again about your spending patterns!";
        }

        // Default responses
        const defaultResponses = [
            "That's a great question! 💡 Can you tell me more about what you're trying to achieve?",
            "I'd love to help! Are you asking about saving money, budgeting, or something else?",
            "Hmm, let me think... 🤔 Are you looking for advice on saving, budgeting, or managing spending?",
            "I'm here to help with financial topics! Try asking about:\n• How to save money\n• Creating a budget\n• Setting goals\n• Controlling spending\n• My spending patterns",
            "That's interesting! 💭 Can you rephrase your question? I'm best at helping with saving, budgeting, and financial planning."
        ];

        // Check if message contains financial keywords
        const financialKeywords = ['money', 'save', 'budget', 'spend', 'goal', 'financial', 'cash', 'dollar', 'bd', 'income', 'expense'];
        const hasFinancialKeyword = financialKeywords.some(keyword => message.includes(keyword));

        if (hasFinancialKeyword) {
            return "I understand you're asking about finances! 💰 Can you be more specific? For example:\n• \"How do I save money?\"\n• \"Help me create a budget\"\n• \"I want to set a saving goal\"";
        }

        return defaultResponses[Math.floor(Math.random() * defaultResponses.length)];
    }

    matches(message, keywords) {
        return keywords.some(keyword => message.includes(keyword));
    }

    scrollToBottom() {
        const messagesContainer = document.getElementById('chatbotMessages');
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
    }

    getTimeString() {
        const now = new Date();
        return now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    calculateWeeklySpent(transactions) {
        if (!transactions || transactions.length === 0) return 0;
        
        const now = new Date();
        const weekStart = new Date(now.setDate(now.getDate() - now.getDay()));
        weekStart.setHours(0, 0, 0, 0);
        
        return transactions
            .filter(t => {
                const transDate = new Date(t.date);
                return transDate >= weekStart;
            })
            .reduce((sum, t) => sum + parseFloat(t.amount || 0), 0);
    }

    saveChatHistory() {
        localStorage.setItem('shababPayChatHistory', JSON.stringify(this.messages.slice(-50))); // Keep last 50 messages
    }

    loadChatHistory() {
        const saved = localStorage.getItem('shababPayChatHistory');
        if (saved) {
            try {
                const savedMessages = JSON.parse(saved);
                if (savedMessages.length > 0) {
                    this.messages = savedMessages;
                    // Restore messages to UI after a short delay to ensure DOM is ready
                    setTimeout(() => {
                        const messagesContainer = document.getElementById('chatbotMessages');
                        if (messagesContainer) {
                            // Hide welcome message
                            const welcomeDiv = messagesContainer.querySelector('.chatbot-welcome');
                            if (welcomeDiv) {
                                welcomeDiv.style.display = 'none';
                            }
                            
                            // Restore messages
                            savedMessages.forEach(msg => {
                                if (msg.type === 'user') {
                                    this.addUserMessage(msg.message, false);
                                } else {
                                    this.addBotMessage(msg.message, false);
                                }
                            });
                        }
                    }, 100);
                }
            } catch (e) {
                console.error('Error loading chat history:', e);
            }
        }
    }
}

// Initialize chatbot when DOM is ready
let chatbot;
document.addEventListener('DOMContentLoaded', () => {
    chatbot = new ShababPayChatbot();
});
