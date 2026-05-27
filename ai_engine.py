import os
import re
import json

# Setup standard responses for general conversation greetings/fallbacks
GREETINGS = ["hi", "hello", "hey", "hii", "greetings", "good morning", "good afternoon"]
GREETING_RESPONSES = (
    "Hello! I am your AI Onboarding Assistant. Ask me anything about company policies, "
    "leave structures, IT setup, equipment, or benefits, and I'll do my best to guide you!"
)

FALLBACK_RESPONSE = (
    "I'm sorry, I couldn't find a specific policy that answers your question. "
    "Try asking about topics like 'work hours', 'leave policies', 'laptop setup', 'health benefits', "
    "or 'code of conduct'. If you need human assistance, please reach out to HR directly!"
)

def get_local_response(query, policy_data, user_profile=None, user_tasks=None):
    """
    Fallback local NLP keyword-matching engine when no OpenAI API Key is provided.
    Performs clean token-matching and scoring across policies to return relevant details.
    Also handles context-aware inquiries about user checklist progress.
    """
    cleaned_query = re.sub(r'[^\w\s]', '', query.lower())
    query_words = set(cleaned_query.split())

    # Detect progress or check-off queries
    progress_triggers = ["progress", "todo", "task", "next", "what should i do", "what is my status", "done", "checklist", "incomplete"]
    if any(trigger in cleaned_query for trigger in progress_triggers) and user_profile and user_tasks:
        completed = [t for t in user_tasks if t["completed"]]
        pending = [t for t in user_tasks if not t["completed"]]
        pct = int(len(completed) / len(user_tasks) * 100) if user_tasks else 0
        
        reply = f"### Onboarding Progress: {user_profile.get('name')}\n\n"
        reply += f"You have completed **{len(completed)}** out of **{len(user_tasks)}** onboarding checklist items (**{pct}%** completed).\n\n"
        
        if pending:
            # Sort pending tasks by due_day and priority
            def sort_key(t):
                priority_weight = 0 if t["priority"] == "High" else (1 if t["priority"] == "Medium" else 2)
                return (t["due_day"], priority_weight)
            
            sorted_pending = sorted(pending, key=sort_key)
            next_task = sorted_pending[0]
            
            reply += f"### Recommended Next Step ➔\n"
            reply += f"As a **{user_profile.get('role')}** in the **{user_profile.get('department')}** department, your next highest-priority task is:\n"
            reply += f"* **{next_task['title']}** (Due: Day {next_task['due_day']} • Priority: **{next_task['priority']}**)\n\n"
            reply += "You can complete this directly on your onboarding checklist tab."
        else:
            reply += "🎉 **Congratulations!** You have completed all checklist modules! Excellent job."
            
        return reply

    # Check for simple greetings
    if any(g in query_words for g in GREETINGS) or (len(query_words) <= 1 and list(query_words) and list(query_words)[0] in GREETINGS):
        return GREETING_RESPONSES

    best_match = None
    max_score = 0

    for policy in policy_data:
        score = 0
        policy_title_lower = policy["title"].lower()
        policy_content_lower = policy["content"].lower()

        # Score based on title matching
        for word in query_words:
            if word in policy_title_lower:
                score += 3  # Higher weight for title matches

        # Score based on explicit keywords array
        for keyword in policy.get("keywords", []):
            if keyword in query_words:
                score += 5  # Highest weight for direct keyword matches

        # Score based on content matching
        for word in query_words:
            # Avoid matching extremely common small words
            if len(word) > 3 and word in policy_content_lower:
                score += 1

        # Check for phrase matches
        if any(keyword in cleaned_query for keyword in policy.get("keywords", [])):
            score += 2

        if score > max_score:
            max_score = score
            best_match = policy

    # Threshold for a match
    if max_score > 1 and best_match:
        response = (
            f"### {best_match['title']} ({best_match['category']} Policy)\n\n"
            f"{best_match['content']}\n\n"
            f"*For more details, you can view this document in the **Policies** section.*"
        )
        return response

    return FALLBACK_RESPONSE

def get_chat_response(query, policy_data, user_profile=None, user_tasks=None):
    """
    Main endpoint for resolving queries. Checks for OpenAI API Key.
    Injects current user profile and onboarding progress context for personalized guidance.
    """
    api_key = os.getenv("OPENAI_API_KEY")
    if not api_key:
        # Fall back to local search engine
        return get_local_response(query, policy_data, user_profile, user_tasks)

    try:
        from openai import OpenAI
        client = OpenAI(api_key=api_key)
        
        # Structure the context from our policies.json
        context = ""
        for policy in policy_data:
            context += f"Policy: {policy['title']} (Category: {policy['category']})\nContent: {policy['content']}\n\n"

        # Build personalized profile and progress context
        user_context = ""
        if user_profile:
            user_context = (
                f"Active User Profile:\n"
                f"- Name: {user_profile.get('name')}\n"
                f"- Role: {user_profile.get('role')}\n"
                f"- Department: {user_profile.get('department')}\n"
                f"- Joined Date: {user_profile.get('joined_date')}\n"
            )
        if user_tasks:
            completed_tasks = [t["title"] for t in user_tasks if t["completed"]]
            pending_tasks = [f"{t['title']} (Due Day {t['due_day']}, {t['priority']} Priority)" for t in user_tasks if not t['completed']]
            user_context += (
                f"\nOnboarding Progress:\n"
                f"- Completed Checklist Items: {', '.join(completed_tasks) if completed_tasks else 'None'}\n"
                f"- Pending Checklist Items:\n  * " + "\n  * ".join(pending_tasks) if pending_tasks else "- Pending Checklist Items: None"
            )

        prompt = f"""
You are the AI Employee Onboarding Assistant for our company. Your role is to help newly joined employees answer their questions, navigate guidelines, complete their onboarding checklist, and settle in smoothly.

Use the user context (profile and progress checklist) below to provide personalized, context-aware onboarding advice. If they ask "what should I do next?" or ask about their checklist status, review their pending tasks and suggest the next highest-priority action based on due date and priority weight.

Active User Context:
---
{user_context}
---

Company Policies Context:
---
{context}
---

User Question: {query}

Provide a helpful, professional, and friendly response. If you refer to a policy, mention its title.
"""
        response = client.chat.completions.create(
            model="gpt-4-turbo",
            messages=[
                {"role": "system", "content": "You are a helpful and polite HR onboarding assistant."},
                {"role": "user", "content": prompt}
            ],
            temperature=0.3
        )
        return response.choices[0].message.content
    except Exception as e:
        print(f"Error using OpenAI API: {e}. Falling back to local NLP.")
        return get_local_response(query, policy_data, user_profile, user_tasks)
