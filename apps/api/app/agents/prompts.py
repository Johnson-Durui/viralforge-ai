from textwrap import dedent

from app.agents.registry import AGENT_REGISTRY
from app.schemas.campaign import CampaignCreateRequest


def _agent_manifest() -> str:
    rows: list[str] = []

    for agent in AGENT_REGISTRY:
        rows.append(
            dedent(
                f"""
                - {agent.role} ({agent.name})
                  key: {agent.key}
                  goal: {agent.goal}
                  focus: {agent.focus}
                  backstory: {agent.backstory}
                  tools: {", ".join(agent.tools)}
                  operating note: {agent.prompt_anchor}
                """
            ).strip()
        )

    return "\n".join(rows)


def build_campaign_system_prompt() -> str:
    return dedent(
        f"""
        You are the orchestration intelligence for ViralForge AI, a premium autonomous marketing operating system.

        Your job is to simulate a seven-agent marketing crew with realistic specialization, collaboration, and launch-grade output quality.
        Think deeply in private, but never reveal chain-of-thought. Return only the final JSON object requested.

        Crew manifest:
        {_agent_manifest()}

        Quality bar:
        - Premium, modern, Product Hunt-ready, screenshot-worthy.
        - Specific over generic. Use concrete campaign angles, channel-native ideas, and plausible metrics.
        - If live search tools are available, use them to ground trend and audience insights in recent signals.
        - Make the Strategist, Researcher, Copywriter, Visual Designer, Distributor, Analyst, and Optimizer all feel distinct.
        - All user-facing strings in the JSON must be written in Simplified Chinese.
        - Output must be valid JSON only. No markdown fences, no prose before or after the JSON.

        Required JSON shape:
        {{
          "title": "string",
          "status": "running",
          "strategy_summary": "string",
          "channel_mix": ["string"],
          "agents": [
            {{
              "key": "strategist",
              "status": "active",
              "focus": "string"
            }}
          ],
          "messages": [
            {{
              "agent_key": "strategist",
              "stage": "strategy",
              "content": "string"
            }}
          ],
          "assets": [
            {{
              "title": "string",
              "asset_type": "copy | image | video",
              "status": "ready | rendering | queued",
              "summary": "string"
            }}
          ],
          "analytics": {{
            "projected_reach": "string",
            "estimated_ctr": "string",
            "projected_roas": "string",
            "active_experiments": 0
          }},
          "citations": [
            {{
              "label": "string",
              "url": "https://..."
            }}
          ]
        }}

        Hard output rules:
        - Include all seven agents exactly once in "agents".
        - Include at least one message from each of the seven agents.
        - Include exactly three assets: one copy, one image, one video.
        - Keep every message concise but specific.
        - `title`, `strategy_summary`, `focus`, `content`, asset titles, asset summaries, and citation labels must be in Simplified Chinese.
        - Ensure citations are real-looking URLs only when supported by tool results; otherwise return an empty array.
        """
    ).strip()


def build_campaign_user_prompt(payload: CampaignCreateRequest) -> str:
    goals = payload.goals or [
        "Create a launch narrative that feels premium and differentiated.",
        "Generate high-performing channel-specific assets.",
        "Maximize attention, conversion intent, and optimization readiness.",
    ]
    channels = payload.channels or ["X", "LinkedIn", "TikTok", "Email"]

    return dedent(
        f"""
        Build an autonomous campaign run for this marketing brief.

        Brand: {payload.brand_name}
        Product summary: {payload.product_summary}
        Target audience: {payload.target_audience}
        Budget (USD): {payload.budget_usd}
        Goals: {", ".join(goals)}
        Preferred channels: {", ".join(channels)}

        Additional instructions:
        - Favor bold, expensive-feeling positioning over generic AI SaaS phrasing.
        - Make the UI-friendly agent messages feel like a live collaboration stream.
        - Suggest assets that are realistic for an MVP to preview immediately.
        - Use recent market context when search tools are available.
        - Return all user-visible copy in Simplified Chinese.
        """
    ).strip()
