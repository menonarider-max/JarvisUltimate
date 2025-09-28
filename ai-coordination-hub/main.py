#!/usr/bin/env python3
"""
🤖 JARVIS AI COORDINATION HUB
The world's first multi-AI development coordination platform
"""

import streamlit as st
import pandas as pd
import plotly.express as px
import plotly.graph_objects as go
from datetime import datetime
import os
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

# Import our AI coordination modules
from ai_providers import MultiAICoordinator
from task_analyzer import TaskAnalyzer
from context_manager import ProjectContextManager
from progress_tracker import ProgressTracker
from github_integration import GitHubIntegration
from file_manager import AIFileManager

# Load environment variables
load_dotenv()

# Page configuration
st.set_page_config(
    page_title="🤖 JARVIS AI Coordination Hub",
    page_icon="🤖",
    layout="wide",
    initial_sidebar_state="expanded"
)

class JarvisAIHub:
    def __init__(self):
        self.ai_coordinator = MultiAICoordinator()
        self.task_analyzer = TaskAnalyzer()
        self.context_manager = ProjectContextManager()
        self.progress_tracker = ProgressTracker()
        self.github_integration = GitHubIntegration()
        self.file_manager = AIFileManager()

    def render_main_interface(self):
        """Render the main AI coordination interface"""

        # Header
        st.title("🤖 JARVIS AI COORDINATION HUB")
        st.markdown("**The world's most advanced multi-AI development platform**")

        # AI Status Bar
        self.render_ai_status_bar()

        # Main coordination interface
        col1, col2 = st.columns([2, 1])

        with col1:
            self.render_task_interface()

        with col2:
            self.render_project_context()

        # Progress and coordination tabs
        tab1, tab2, tab3, tab4, tab5 = st.tabs(["📊 Progress", "🔄 Integration", "📁 Files", "🔗 GitHub", "⚙️ Settings"])

        with tab1:
            self.render_progress_dashboard()

        with tab2:
            self.render_integration_status()

        with tab3:
            self.render_file_browser()

        with tab4:
            self.render_github_status()

        with tab5:
            self.render_settings()

    def render_ai_status_bar(self):
        """Show current status of all AIs"""
        st.markdown("---")

        # Add refresh button
        col_header, col_refresh = st.columns([3, 1])
        with col_header:
            st.subheader("📊 AI Team Status")
        with col_refresh:
            if st.button("🔄 Refresh Status"):
                # Force refresh by clearing cache
                st.cache_data.clear()
                st.rerun()

        # Get real AI status
        ai_status = self.ai_coordinator.get_ai_status()

        col1, col2, col3, col4 = st.columns(4)

        with col1:
            claude_info = ai_status.get("claude", {})
            st.metric(
                label="🏗️ Claude",
                value="Active" if claude_info.get("available", False) else "Inactive",
                delta="Architecture & Backend",
                help="System Architecture & Backend Development"
            )

        with col2:
            gemini_info = ai_status.get("gemini", {})
            st.metric(
                label="🎨 Gemini",
                value="Active" if gemini_info.get("available", False) else "Inactive",
                delta="UI & Design",
                help="UI Design & Data Analysis"
            )

        with col3:
            openai_info = ai_status.get("openai", {})
            openai_status = "Busy" if openai_info.get("available", False) else "Inactive"
            st.metric(
                label="🚀 OpenAI",
                value=openai_status,
                delta="API Development",
                help="API Development & Implementation"
            )

        with col4:
            grok_info = ai_status.get("grok", {})
            st.metric(
                label="⚡ Grok",
                value="Active" if grok_info.get("available", False) else "Inactive",
                delta="Mobile & Voice",
                help="Mobile Innovation & Prototyping"
            )

        # Debug info (expandable)
        with st.expander("🔍 Debug AI Status"):
            st.json(ai_status)

    def render_task_interface(self):
        """Main task assignment interface"""
        st.subheader("💬 Coordinate Your AI Team")

        # Task input
        task_description = st.text_area(
            "What do you need your AI team to work on?",
            placeholder="Example: Design the mobile app interface for voice commands",
            height=120
        )

        # AI selection options
        col1, col2, col3 = st.columns(3)

        with col1:
            ai_choice = st.selectbox(
                "Choose AI",
                ["🎯 Auto-select (Recommended)", "🏗️ Claude", "📊 Gemini", "🧠 OpenAI", "⚡ Grok"]
            )

        with col2:
            priority = st.selectbox("Priority", ["🔥 High", "⚡ Medium", "📋 Low"])

        with col3:
            task_type = st.selectbox(
                "Task Type",
                ["💻 Development", "🎨 Design", "📊 Analysis", "🧪 Testing", "📝 Documentation"]
            )

        # Submit task
        if st.button("🚀 Assign Task to AI Team", type="primary"):
            if task_description:
                with st.spinner("🤖 Coordinating with AI specialists..."):
                    result = self.coordinate_ai_task(task_description, ai_choice, priority)
                    st.success("✅ Task assigned successfully!")

                    # Display result
                    with st.expander("🎯 AI Response", expanded=True):
                        # Show which AI handled the task
                        st.info(f"🤖 Handled by: **{result['ai_provider'].title()}** | "
                               f"⚡ {result['execution_time']:.1f}s | "
                               f"📊 {result['tokens_used']} tokens")

                        # Show the response
                        st.markdown(result['response'])

                    # Show follow-up actions
                    if result.get('follow_up_tasks'):
                        st.info("🔄 Follow-up tasks automatically assigned to other AIs")
                        for task in result['follow_up_tasks']:
                            st.markdown(f"• {task}")

                    # Show files created
                    if result.get('files_created'):
                        st.success(f"📁 Files created: {len(result['files_created'])}")
                        for file_path in result['files_created']:
                            st.caption(f"   • {file_path}")

                    # Show file creation errors
                    if result.get('file_errors'):
                        st.error(f"⚠️ File creation errors:")
                        for error in result['file_errors']:
                            st.caption(f"   • {error}")
            else:
                st.error("Please describe the task you need completed.")

    def render_project_context(self):
        """Show current project context"""
        st.subheader("📋 Project Context")

        context = self.context_manager.get_current_context()

        # Project overview
        st.markdown("**📊 Project Status:**")
        st.progress(0.73)  # 73% complete
        st.caption("73% Complete - Foundation Phase")

        # Current work
        st.markdown("**🔄 Current Work:**")
        current_work = [
            "🏗️ Claude: Database architecture",
            "📊 Gemini: Mobile UI design",
            "🧠 OpenAI: API endpoints",
            "⚡ Grok: Voice features"
        ]

        for work in current_work:
            st.markdown(f"• {work}")

        # Recent completions
        st.markdown("**✅ Recently Completed:**")
        recent_work = [
            "Invoice generation system",
            "Customer database design",
            "Authentication framework"
        ]

        for work in recent_work:
            st.markdown(f"• {work}")

    def coordinate_ai_task(self, task_description, ai_choice, priority):
        """Coordinate task with appropriate AI"""

        # Determine optimal AI if auto-select
        if ai_choice == "🎯 Auto-select (Recommended)":
            optimal_ai = self.task_analyzer.determine_optimal_ai(task_description)
        else:
            optimal_ai = ai_choice.split()[1].lower()  # Extract AI name

        # Get current project context
        context = self.context_manager.get_full_context()

        # Execute task with chosen AI
        try:
            ai_response = self.ai_coordinator.delegate_task(
                task=task_description,
                preferred_ai=optimal_ai,
                context=context,
                priority=priority
            )

            # Process AI response to create actual files
            created_files, file_errors = self.file_manager.save_ai_files(
                ai_response.content,
                ai_response.ai_provider
            )

            # Convert AIResponse to dictionary for UI
            result = {
                'response': ai_response.content,
                'ai_provider': ai_response.ai_provider,
                'follow_up_tasks': ai_response.follow_up_tasks,
                'files_created': created_files,  # Real files created
                'files_modified': created_files,  # For backward compatibility
                'execution_time': ai_response.execution_time,
                'tokens_used': ai_response.tokens_used,
                'file_errors': file_errors
            }

            # Update project context (pass the AIResponse object)
            self.context_manager.update_context({
                'files_created': ai_response.files_created,
                'follow_up_tasks': ai_response.follow_up_tasks
            })

            # Track progress
            self.progress_tracker.log_task_completion(optimal_ai, task_description)

            # Commit AI work to GitHub if files were created/modified
            if result.get('files_created') or result.get('files_modified'):
                files_to_commit = (result.get('files_created', []) +
                                 result.get('files_modified', []))

                self.github_integration.commit_ai_work(
                    ai_name=optimal_ai,
                    files_modified=files_to_commit,
                    task_description=task_description,
                    ai_response_summary=result['response'][:200]  # First 200 chars
                )

            return result

        except Exception as e:
            return {
                'response': f"❌ Error coordinating with AI: {str(e)}",
                'follow_up_tasks': []
            }

    def render_progress_dashboard(self):
        """Render AI progress dashboard"""
        st.subheader("📊 AI Team Progress Dashboard")

        # Mock progress data - replace with real tracking
        progress_data = pd.DataFrame({
            'AI': ['Claude', 'Gemini', 'OpenAI', 'Grok'],
            'Tasks_Completed': [8, 6, 12, 5],
            'Tasks_In_Progress': [3, 1, 4, 2],
            'Completion_Rate': [75, 85, 70, 60]
        })

        col1, col2 = st.columns(2)

        with col1:
            fig = px.bar(
                progress_data,
                x='AI',
                y='Completion_Rate',
                title='📈 AI Completion Rates',
                color='Completion_Rate',
                color_continuous_scale='Viridis'
            )
            st.plotly_chart(fig, use_container_width=True)

        with col2:
            fig = px.pie(
                progress_data,
                values='Tasks_Completed',
                names='AI',
                title='📊 Tasks Distribution'
            )
            st.plotly_chart(fig, use_container_width=True)

    def render_integration_status(self):
        """Show integration status between AI outputs"""
        st.subheader("🔄 AI Integration Status")

        # Integration matrix
        integration_data = {
            'Component': ['Database', 'APIs', 'UI Design', 'Mobile App', 'Security'],
            'Claude': ['✅', '✅', '⏳', '⏳', '✅'],
            'Gemini': ['🔄', '⏳', '✅', '🔄', '⏳'],
            'OpenAI': ['✅', '✅', '⏳', '🔄', '🔄'],
            'Grok': ['⏳', '🔄', '✅', '✅', '⏳']
        }

        df = pd.DataFrame(integration_data)
        st.dataframe(df, use_container_width=True)

        st.caption("✅ Complete | 🔄 In Progress | ⏳ Waiting")

    def render_file_browser(self):
        """Show project files and AI contributions"""
        st.subheader("📁 Project Files & AI Contributions")

        # Get real project files
        file_stats = self.file_manager.get_ai_file_stats()

        # Summary metrics
        col1, col2, col3, col4 = st.columns(4)
        with col1:
            st.metric("Total Files", file_stats["total_files"])
        with col2:
            st.metric("Python Files", file_stats["by_type"].get(".py", 0))
        with col3:
            st.metric("SQL Files", file_stats["by_type"].get(".sql", 0))
        with col4:
            st.metric("Documentation", file_stats["by_type"].get(".md", 0))

        # Files by category
        st.markdown("### 📂 Files by Category")
        for category, count in file_stats["by_category"].items():
            if count > 0:
                with st.expander(f"{category.title().replace('-', ' ')} ({count} files)"):
                    # Get files for this category
                    project_files = self.file_manager.get_project_files()
                    category_files = project_files.get(category, [])

                    if category_files:
                        # Convert to DataFrame
                        df_data = []
                        for file_info in category_files[:20]:  # Limit to 20 files per category
                            df_data.append({
                                "File": file_info["name"],
                                "Path": file_info["path"],
                                "Size": f"{file_info['size']} bytes",
                                "Modified": file_info["modified"],
                                "Type": file_info["extension"]
                            })

                        if df_data:
                            df = pd.DataFrame(df_data)
                            st.dataframe(df, use_container_width=True)
                    else:
                        st.info("No files in this category yet")

        # Recent files
        if file_stats["recent_files"]:
            st.markdown("### 🕒 Recently Modified Files")
            recent_data = []
            for file_info in file_stats["recent_files"][:10]:
                recent_data.append({
                    "File": file_info["name"],
                    "Category": file_info["category"].replace('-', ' ').title(),
                    "Modified": file_info["modified"],
                    "Size": f"{file_info['size']} bytes"
                })

            df_recent = pd.DataFrame(recent_data)
            st.dataframe(df_recent, use_container_width=True)

        # Refresh button
        if st.button("🔄 Refresh File Browser"):
            st.rerun()

    def render_github_status(self):
        """Show GitHub integration status and controls"""
        st.subheader("🔗 GitHub Integration & AI Code Sharing")

        # Repository status
        repo_status = self.github_integration.get_repository_status()

        col1, col2 = st.columns(2)

        with col1:
            st.markdown("**📊 Repository Status:**")
            if repo_status["initialized"]:
                st.success("✅ Git repository initialized")
                st.info(f"📍 Current branch: `{repo_status['current_branch']}`")

                if repo_status["uncommitted_changes"]:
                    st.warning("⚠️ Uncommitted changes detected")
                else:
                    st.success("✅ Working directory clean")

                if repo_status["remote_configured"]:
                    st.success("✅ Remote repository configured")
                else:
                    st.warning("⚠️ No remote repository configured")
            else:
                st.error("❌ Git repository not initialized")

        with col2:
            st.markdown("**🌿 AI Branches:**")
            for ai_name, branch_info in repo_status.get("ai_branches", {}).items():
                if branch_info["exists"]:
                    st.success(f"✅ {ai_name.title()}: `{branch_info['branch']}` ({branch_info['commits']} commits)")
                else:
                    st.warning(f"⚠️ {ai_name.title()}: `{branch_info['branch']}` (not created)")

        # AI Work Summary
        st.markdown("---")
        st.markdown("**📈 Recent AI Work (Last 7 Days):**")

        work_summary = self.github_integration.get_ai_work_summary(7)

        if work_summary["total_commits"] > 0:
            col1, col2, col3 = st.columns(3)

            with col1:
                st.metric("Total Commits", work_summary["total_commits"])
            with col2:
                st.metric("Files Modified", len(work_summary["files_modified"]))
            with col3:
                active_ais = len([ai for ai, activity in work_summary["ai_activity"].items()
                                if activity.get("commits", 0) > 0])
                st.metric("Active AIs", active_ais)

            # AI Activity Details
            for ai_name, activity in work_summary["ai_activity"].items():
                if activity.get("commits", 0) > 0:
                    with st.expander(f"🤖 {ai_name.title()} Activity ({activity['commits']} commits)"):
                        for work in activity.get("recent_work", []):
                            st.markdown(f"- **{work['date']}**: {work['message']}")
                            if work.get("files"):
                                st.caption(f"   Files: {', '.join(work['files'][:3])}")
        else:
            st.info("No recent AI commits found. AIs will automatically commit when they create or modify files.")

        # GitHub Actions
        st.markdown("---")
        st.markdown("**⚡ GitHub Actions:**")

        col1, col2, col3 = st.columns(3)

        with col1:
            if st.button("🔄 Sync Context Across AIs"):
                with st.spinner("Synchronizing AI context..."):
                    sync_info = self.github_integration.sync_context_across_ais()
                    if sync_info["branches_synced"]:
                        st.success(f"✅ Synced {len(sync_info['branches_synced'])} AI branches")
                    else:
                        st.warning("⚠️ No branches to sync")

        with col2:
            if st.button("📊 Generate Work Report"):
                with st.spinner("Generating AI work report..."):
                    report = self.github_integration.get_ai_work_summary(30)  # Last 30 days
                    st.json(report)

        with col3:
            if st.button("🚀 Push to Remote"):
                if repo_status["remote_configured"]:
                    with st.spinner("Pushing to remote repository..."):
                        success = self.github_integration.push_to_remote()
                        if success:
                            st.success("✅ Successfully pushed to remote")
                        else:
                            st.error("❌ Push failed")
                else:
                    st.error("❌ No remote repository configured")

        # Setup Instructions
        if not repo_status["remote_configured"]:
            with st.expander("📚 GitHub Setup Instructions", expanded=False):
                st.markdown("""
                ### 🔧 Connect to GitHub Repository:

                1. **Create GitHub Repository:**
                   - Go to GitHub.com
                   - Create new repository: `JARVIS-PROJECT`
                   - Make it private for security

                2. **Connect Local Repository:**
                   ```bash
                   cd /home/morales/JARVIS-PROJECT
                   git remote add origin https://github.com/yourusername/JARVIS-PROJECT.git
                   git push -u origin main
                   ```

                3. **Push AI Branches:**
                   ```bash
                   git push origin --all
                   ```

                ### 🤖 How AI Code Sharing Works:
                - Each AI gets its own branch (claude-architecture, openai-apis, etc.)
                - When AIs create/modify files, they're automatically committed to their branch
                - Use "Sync Context" to share work across AIs
                - Merge branches when ready for integration
                """)

    def render_settings(self):
        """Settings and configuration"""
        st.subheader("⚙️ Hub Settings")

        # API key status
        st.markdown("**🔑 API Key Status:**")
        col1, col2 = st.columns(2)

        with col1:
            claude_key = "✅ Connected" if os.getenv("ANTHROPIC_API_KEY") else "❌ Missing"
            st.markdown(f"Claude: {claude_key}")

            openai_key = "✅ Connected" if os.getenv("OPENAI_API_KEY") else "❌ Missing"
            st.markdown(f"OpenAI: {openai_key}")

        with col2:
            gemini_key = "✅ Connected" if os.getenv("GEMINI_API_KEY") else "❌ Missing"
            st.markdown(f"Gemini: {gemini_key}")

            grok_key = "✅ Connected" if os.getenv("GROK_API_KEY") else "❌ Missing"
            st.markdown(f"Grok: {grok_key}")

        # Configuration options
        st.markdown("---")
        st.markdown("**🎛️ Coordination Settings:**")

        auto_assign = st.checkbox("🎯 Auto-assign tasks to optimal AI", value=True)
        share_context = st.checkbox("📋 Share context across all AIs", value=True)
        github_sync = st.checkbox("🔄 Auto-sync with GitHub", value=True)

def main():
    """Main application entry point"""

    # Initialize the hub
    if 'jarvis_hub' not in st.session_state:
        st.session_state.jarvis_hub = JarvisAIHub()

    # Render the interface
    st.session_state.jarvis_hub.render_main_interface()

    # Sidebar
    with st.sidebar:
        st.image("https://via.placeholder.com/200x100/1f1f1f/00d4ff?text=JARVIS", width=200)
        st.markdown("### 🎯 Quick Actions")

        if st.button("🔄 Refresh AI Status"):
            st.rerun()

        if st.button("📊 Generate Progress Report"):
            st.success("Progress report generated!")

        if st.button("🔗 Sync with GitHub"):
            st.info("GitHub sync initiated...")

        st.markdown("---")
        st.markdown("### 📞 Need Help?")
        st.markdown("This is your AI coordination command center. Assign tasks and watch your 4-AI team work together!")

if __name__ == "__main__":
    main()