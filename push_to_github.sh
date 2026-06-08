#!/bin/bash
# push_to_github.sh
# Automated script to initialize git and push the Grow Singapore 2050 3D game
# to Yu Jian's GitHub repository.

# Colors for output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
RED='\033[0;31m'
NC='\033[0m' # No Color

echo -e "${BLUE}=== Grow Singapore 2050 — Git Deployment ===${NC}"

# Check for Xcode license issue
if [[ "$OSTYPE" == "darwin"* ]]; then
    echo -e "${BLUE}Checking Xcode license state...${NC}"
    # Test if git is working
    git --version &>/dev/null
    if [ $? -ne 0 ]; then
        echo -e "${RED}Error: Xcode Command Line Tools license must be accepted before git can run.${NC}"
        echo -e "Please open a terminal and run:"
        echo -e "  ${GREEN}sudo xcodebuild -license${NC}"
        echo -e "And scroll to the bottom, type 'agree' and press Enter."
        echo -e "Then re-run this script."
        exit 1
    fi
fi

# Initialize repository if not already done
if [ ! -d .git ]; then
    echo -e "${BLUE}Initializing new Git repository...${NC}"
    git init
    if [ $? -ne 0 ]; then
        echo -e "${RED}Failed to initialize git.${NC}"
        exit 1
    fi
else
    echo -e "${BLUE}Git repository already initialized.${NC}"
fi

# Add Remote origin
REMOTE_URL="https://github.com/yujiankoh/PickARoad.git"
echo -e "${BLUE}Setting remote origin to: $REMOTE_URL${NC}"
git remote remove origin 2>/dev/null
git remote add origin "$REMOTE_URL"

# Stage all files
echo -e "${BLUE}Staging files...${NC}"
git add .

# Check if there is anything to commit
if git diff-index --quiet HEAD -- 2>/dev/null; then
    # If no commits exist yet, diff-index might return status code, check status
    if git status | grep -q "nothing to commit"; then
        echo -e "${GREEN}No changes to commit.${NC}"
    else
        # Commit for first time
        echo -e "${BLUE}Creating commit...${NC}"
        git commit -m "feat: implement 3D browser engine using Three.js for Grow Singapore 2050"
    fi
else
    # Create commit for existing repo
    echo -e "${BLUE}Creating commit...${NC}"
    git commit -m "feat: implement 3D browser engine using Three.js for Grow Singapore 2050"
fi

# Setup branch
BRANCH_NAME="feature/3d-game"
echo -e "${BLUE}Switching to branch: $BRANCH_NAME...${NC}"
git checkout -b "$BRANCH_NAME" 2>/dev/null || git checkout "$BRANCH_NAME"

# Push to GitHub
echo -e "${BLUE}Pushing code to GitHub on branch $BRANCH_NAME...${NC}"
echo -e "Note: If this is your first time connecting, Git may ask for your GitHub credentials."
git push -u origin "$BRANCH_NAME"

if [ $? -eq 0 ]; then
    echo -e "${GREEN}SUCCESS! Grow Singapore 2050 3D has been successfully pushed to:${NC}"
    echo -e "${GREEN}Repository: $REMOTE_URL${NC}"
    echo -e "${GREEN}Branch: $BRANCH_NAME${NC}"
else
    echo -e "${RED}Push failed. Please ensure you have access to the repository and your credentials are set up.${NC}"
    echo -e "You can try running this command manually to resolve auth issues:"
    echo -e "  ${GREEN}git push -u origin $BRANCH_NAME${NC}"
fi
