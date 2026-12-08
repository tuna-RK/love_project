export const DIARY_ISSUE_MARKER = "<!-- love-sim-diary-issue -->";
export const PR_REVIEW_BOT_MARKER = "<!-- love-sim-code-review-bot -->";
export const DIARY_ISSUE_TITLE = "[Love Sim] 開発恋愛日誌 — Commit Story";

export class GitHubClient {
  constructor({ token, owner, repo }) {
    this.token = token;
    this.owner = owner;
    this.repo = repo;
  }

  async request(apiPath, method = "GET", body = null) {
    const response = await fetch(`https://api.github.com${apiPath}`, {
      method,
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: `Bearer ${this.token}`,
        "X-GitHub-Api-Version": "2022-11-28",
        ...(body ? { "Content-Type": "application/json" } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });

    if (!response.ok) {
      const text = await response.text();
      const err = new Error(
        `GitHub API error (${method} ${apiPath} -> ${response.status}): ${text}`
      );
      err.status = response.status;
      throw err;
    }

    if (response.status === 204) return null;
    return response.json();
  }

  async listPaginated(apiPath, maxPages = 10) {
    const results = [];
    const sep = apiPath.includes("?") ? "&" : "?";
    for (let page = 1; page <= maxPages; page += 1) {
      const pageItems = await this.request(
        `${apiPath}${sep}per_page=100&page=${page}`
      );
      if (!Array.isArray(pageItems) || pageItems.length === 0) break;
      results.push(...pageItems);
      if (pageItems.length < 100) break;
    }
    return results;
  }

  async findDiaryIssue() {
    const issues = await this.listPaginated(
      `/repos/${this.owner}/${this.repo}/issues?state=open`,
      5
    );
    return (
      issues.find(
        (issue) =>
          !issue.pull_request &&
          ((typeof issue.body === "string" &&
            issue.body.includes(DIARY_ISSUE_MARKER)) ||
            issue.title === DIARY_ISSUE_TITLE)
      ) || null
    );
  }

  async createDiaryIssue(initialBody) {
    return this.request(`/repos/${this.owner}/${this.repo}/issues`, "POST", {
      title: DIARY_ISSUE_TITLE,
      body: initialBody,
    });
  }

  async updateIssueBody(issueNumber, body) {
    return this.request(
      `/repos/${this.owner}/${this.repo}/issues/${issueNumber}`,
      "PATCH",
      { body }
    );
  }

  async postIssueComment(issueNumber, body) {
    return this.request(
      `/repos/${this.owner}/${this.repo}/issues/${issueNumber}/comments`,
      "POST",
      { body }
    );
  }

  async getPullRequestLabels(prNumber) {
    try {
      const pr = await this.request(
        `/repos/${this.owner}/${this.repo}/pulls/${prNumber}`
      );
      return Array.isArray(pr?.labels) ? pr.labels : [];
    } catch {
      return [];
    }
  }

  async upsertPrReviewComment(prNumber, body) {
    const comments = await this.listPaginated(
      `/repos/${this.owner}/${this.repo}/issues/${prNumber}/comments`,
      10
    );
    const existing = comments.find(
      (c) => typeof c.body === "string" && c.body.includes(PR_REVIEW_BOT_MARKER)
    );

    if (existing) {
      return this.request(
        `/repos/${this.owner}/${this.repo}/issues/comments/${existing.id}`,
        "PATCH",
        { body }
      );
    }

    return this.request(
      `/repos/${this.owner}/${this.repo}/issues/${prNumber}/comments`,
      "POST",
      { body }
    );
  }
}
