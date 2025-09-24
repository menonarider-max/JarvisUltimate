"""
🔗 GITHUB INTEGRATION MODULE
Automatic code sharing and version control for multi-AI coordination
"""

import os
import json
import subprocess
from datetime import datetime
from pathlib import Path
from typing import Dict, List, Any, Optional
import git
from git import Repo, InvalidGitRepositoryError

class GitHubIntegration:
    """
    Handles GitHub integration for AI code sharing and collaboration
    """

    def __init__(self, project_root: str = "/home/morales/JARVIS-PROJECT"):
        self.project_root = Path(project_root)
        self.repo = None
        self.branches = {
            "main": "main",
            "claude": "claude-architecture",
            "openai": "openai-apis",
            "gemini": "gemini-design",
            "grok": "grok-mobile",
            "coordination": "ai-coordination"
        }
        self.initialize_repository()

    def initialize_repository(self):
        """Initialize or connect to existing Git repository"""
        try:
            # Try to open existing repository
            self.repo = Repo(self.project_root)
            print("✅ Connected to existing Git repository")

            # Ensure all AI branches exist
            self._ensure_ai_branches_exist()

        except InvalidGitRepositoryError:
            # Initialize new repository
            print("🔧 No Git repository found. Initializing...")
            self._initialize_new_repository()

        except Exception as e:
            print(f"⚠️ Git initialization error: {e}")
            self.repo = None

    def _initialize_new_repository(self):
        """Initialize a new Git repository with AI branches"""
        try:
            # Initialize repository
            self.repo = Repo.init(self.project_root)

            # Create initial commit
            self._create_initial_commit()

            # Create AI branches
            self._create_ai_branches()

            print("✅ Git repository initialized with AI branches")

        except Exception as e:
            print(f"❌ Failed to initialize repository: {e}")
            self.repo = None

    def _create_initial_commit(self):
        """Create initial commit with current project state"""
        try:
            # Add all current files
            self.repo.git.add('.')

            # Create initial commit
            self.repo.index.commit(
                "🚀 Initial JARVIS AI Coordination Hub setup\n\n"
                "- Multi-AI coordination system\n"
                "- Claude, OpenAI, Gemini, Grok integration\n"
                "- Intelligent task routing\n"
                "- Shared project context\n"
                "- Progress tracking\n\n"
                "🤖 Generated with AI Coordination Hub"
            )

        except Exception as e:
            print(f"⚠️ Initial commit failed: {e}")

    def _ensure_ai_branches_exist(self):
        """Ensure all AI-specific branches exist"""
        existing_branches = [branch.name for branch in self.repo.branches]

        for ai_name, branch_name in self.branches.items():
            if ai_name != "main" and branch_name not in existing_branches:
                self._create_branch(branch_name)

    def _create_ai_branches(self):
        """Create branches for each AI"""
        for ai_name, branch_name in self.branches.items():
            if ai_name != "main":  # Skip main branch
                self._create_branch(branch_name)

    def _create_branch(self, branch_name: str):
        """Create a new branch"""
        try:
            # Create new branch from main
            new_branch = self.repo.create_head(branch_name)
            print(f"✅ Created branch: {branch_name}")

        except Exception as e:
            print(f"⚠️ Failed to create branch {branch_name}: {e}")

    def commit_ai_work(self, ai_name: str, files_modified: List[str],
                      task_description: str, ai_response_summary: str) -> bool:
        """
        Commit AI work to appropriate branch
        """
        if not self.repo:
            print("❌ No Git repository available")
            return False

        try:
            # Get AI branch name
            branch_name = self.branches.get(ai_name, f"{ai_name}-work")

            # Switch to AI branch
            self._switch_to_branch(branch_name)

            # Stage modified files
            files_added = []
            for file_path in files_modified:
                if self._stage_file(file_path):
                    files_added.append(file_path)

            if not files_added:
                print(f"⚠️ No files to commit for {ai_name}")
                return False

            # Create commit message
            commit_message = self._generate_commit_message(
                ai_name, task_description, ai_response_summary, files_added
            )

            # Commit changes
            self.repo.index.commit(commit_message)

            print(f"✅ {ai_name.title()} work committed to {branch_name}")
            print(f"   Files: {', '.join(files_added)}")

            # Switch back to main
            self._switch_to_branch("main")

            return True

        except Exception as e:
            print(f"❌ Failed to commit {ai_name} work: {e}")
            return False

    def _switch_to_branch(self, branch_name: str):
        """Switch to specified branch"""
        try:
            # Check if branch exists
            if branch_name not in [branch.name for branch in self.repo.branches]:
                self._create_branch(branch_name)

            # Switch to branch
            self.repo.git.checkout(branch_name)

        except Exception as e:
            print(f"⚠️ Failed to switch to branch {branch_name}: {e}")

    def _stage_file(self, file_path: str) -> bool:
        """Stage a file for commit"""
        try:
            # Convert to relative path from project root
            if file_path.startswith('/'):
                relative_path = Path(file_path).relative_to(self.project_root)
            else:
                relative_path = Path(file_path)

            # Check if file exists
            full_path = self.project_root / relative_path
            if not full_path.exists():
                print(f"⚠️ File not found: {full_path}")
                return False

            # Stage the file
            self.repo.git.add(str(relative_path))
            return True

        except Exception as e:
            print(f"⚠️ Failed to stage file {file_path}: {e}")
            return False

    def _generate_commit_message(self, ai_name: str, task_description: str,
                                response_summary: str, files_added: List[str]) -> str:
        """Generate descriptive commit message"""

        # AI-specific emojis
        ai_emojis = {
            "claude": "🏗️",
            "openai": "🚀",
            "gemini": "🎨",
            "grok": "⚡"
        }

        emoji = ai_emojis.get(ai_name, "🤖")

        # Create commit message
        commit_msg = f"{emoji} {ai_name.title()}: {task_description[:60]}\n\n"

        # Add work summary
        if response_summary:
            summary_lines = response_summary.split('\n')[:3]  # First 3 lines
            for line in summary_lines:
                if line.strip():
                    commit_msg += f"• {line.strip()[:80]}\n"

        # Add files modified
        commit_msg += f"\nFiles modified:\n"
        for file_path in files_added[:5]:  # Max 5 files in commit message
            commit_msg += f"- {Path(file_path).name}\n"

        if len(files_added) > 5:
            commit_msg += f"- ... and {len(files_added) - 5} more files\n"

        # Add coordination footer
        commit_msg += f"\n🤖 Generated by {ai_name.title()} via AI Coordination Hub\n"
        commit_msg += f"📅 {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}"

        return commit_msg

    def merge_ai_work_to_main(self, ai_name: str) -> bool:
        """
        Merge AI branch work back to main branch
        """
        if not self.repo:
            return False

        try:
            branch_name = self.branches.get(ai_name, f"{ai_name}-work")

            # Switch to main
            self.repo.git.checkout("main")

            # Merge AI branch
            self.repo.git.merge(branch_name, '--no-ff', '-m',
                              f"🔀 Merge {ai_name.title()} work from {branch_name}")

            print(f"✅ Merged {ai_name} work to main branch")
            return True

        except Exception as e:
            print(f"❌ Failed to merge {ai_name} work: {e}")
            return False

    def sync_context_across_ais(self) -> Dict[str, Any]:
        """
        Synchronize project context across all AI branches
        """
        context_info = {
            "last_sync": datetime.now().isoformat(),
            "branches_synced": [],
            "conflicts": [],
            "latest_commits": {}
        }

        if not self.repo:
            return context_info

        try:
            # Get latest commits from each AI branch
            for ai_name, branch_name in self.branches.items():
                if ai_name == "main":
                    continue

                try:
                    # Get latest commit from AI branch
                    commit = list(self.repo.iter_commits(branch_name, max_count=1))[0]
                    context_info["latest_commits"][ai_name] = {
                        "hash": commit.hexsha[:8],
                        "message": commit.message.split('\n')[0],
                        "author": str(commit.author),
                        "date": commit.committed_datetime.isoformat()
                    }
                    context_info["branches_synced"].append(branch_name)

                except Exception as e:
                    context_info["conflicts"].append(f"{branch_name}: {str(e)}")

        except Exception as e:
            print(f"⚠️ Context sync failed: {e}")

        return context_info

    def get_ai_work_summary(self, days_back: int = 7) -> Dict[str, Any]:
        """
        Get summary of AI work across all branches
        """
        summary = {
            "period_days": days_back,
            "ai_activity": {},
            "total_commits": 0,
            "files_modified": set()
        }

        if not self.repo:
            return summary

        try:
            # Get commits from last N days
            since_date = datetime.now().replace(hour=0, minute=0, second=0, microsecond=0)
            since_date = since_date.replace(day=since_date.day - days_back)

            for ai_name, branch_name in self.branches.items():
                if ai_name == "main":
                    continue

                try:
                    commits = list(self.repo.iter_commits(
                        branch_name,
                        since=since_date.strftime('%Y-%m-%d')
                    ))

                    ai_commits = []
                    for commit in commits:
                        # Get files modified in commit
                        files_in_commit = []
                        for item in commit.stats.files:
                            files_in_commit.append(item)
                            summary["files_modified"].add(item)

                        ai_commits.append({
                            "hash": commit.hexsha[:8],
                            "message": commit.message.split('\n')[0][:100],
                            "date": commit.committed_datetime.strftime('%Y-%m-%d %H:%M'),
                            "files": files_in_commit
                        })

                    summary["ai_activity"][ai_name] = {
                        "commits": len(ai_commits),
                        "recent_work": ai_commits[:5]  # Last 5 commits
                    }
                    summary["total_commits"] += len(ai_commits)

                except Exception as e:
                    summary["ai_activity"][ai_name] = {"error": str(e)}

            summary["files_modified"] = list(summary["files_modified"])

        except Exception as e:
            print(f"⚠️ Work summary failed: {e}")

        return summary

    def create_ai_pull_request_summary(self, ai_name: str) -> str:
        """
        Generate pull request summary for AI work
        """
        if not self.repo:
            return "No repository available"

        try:
            branch_name = self.branches.get(ai_name, f"{ai_name}-work")

            # Get commits since main
            commits = list(self.repo.iter_commits(f"{branch_name}...main"))

            if not commits:
                return f"No new commits in {branch_name}"

            # Generate PR summary
            pr_summary = f"## 🤖 {ai_name.title()} Work Summary\n\n"
            pr_summary += f"**Branch**: `{branch_name}`\n"
            pr_summary += f"**Commits**: {len(commits)}\n\n"

            pr_summary += "### 📝 Changes Made:\n"
            for commit in commits[:10]:  # Last 10 commits
                pr_summary += f"- {commit.message.split(chr(10))[0]}\n"

            if len(commits) > 10:
                pr_summary += f"- ... and {len(commits) - 10} more commits\n"

            # Add files changed
            files_changed = set()
            for commit in commits:
                for file_path in commit.stats.files:
                    files_changed.add(file_path)

            if files_changed:
                pr_summary += f"\n### 📁 Files Modified ({len(files_changed)}):\n"
                for file_path in list(files_changed)[:15]:  # Max 15 files
                    pr_summary += f"- `{file_path}`\n"

                if len(files_changed) > 15:
                    pr_summary += f"- ... and {len(files_changed) - 15} more files\n"

            pr_summary += f"\n🤖 Generated by AI Coordination Hub"

            return pr_summary

        except Exception as e:
            return f"Error generating PR summary: {e}"

    def push_to_remote(self, branch_name: str = None) -> bool:
        """
        Push changes to remote repository
        """
        if not self.repo:
            print("❌ No repository available")
            return False

        try:
            # Push specific branch or current branch
            if branch_name:
                self.repo.git.push('origin', branch_name)
                print(f"✅ Pushed {branch_name} to remote")
            else:
                self.repo.git.push()
                print("✅ Pushed current branch to remote")

            return True

        except Exception as e:
            print(f"❌ Push failed: {e}")
            return False

    def get_repository_status(self) -> Dict[str, Any]:
        """
        Get current repository status
        """
        status = {
            "initialized": False,
            "current_branch": None,
            "uncommitted_changes": False,
            "ai_branches": {},
            "remote_configured": False
        }

        if not self.repo:
            return status

        try:
            status["initialized"] = True
            status["current_branch"] = self.repo.active_branch.name
            status["uncommitted_changes"] = bool(self.repo.is_dirty())

            # Check AI branches
            for ai_name, branch_name in self.branches.items():
                if ai_name != "main":
                    branch_exists = branch_name in [b.name for b in self.repo.branches]
                    status["ai_branches"][ai_name] = {
                        "branch": branch_name,
                        "exists": branch_exists,
                        "commits": len(list(self.repo.iter_commits(branch_name, max_count=50))) if branch_exists else 0
                    }

            # Check remote
            status["remote_configured"] = len(self.repo.remotes) > 0

        except Exception as e:
            status["error"] = str(e)

        return status