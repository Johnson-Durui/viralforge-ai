from textwrap import dedent

from app.agents.registry import AGENT_REGISTRY
from app.schemas.campaign import CampaignCreateRequest


def _agent_manifest() -> str:
    rows: list[str] = []
    for agent in AGENT_REGISTRY:
        rows.append(
            dedent(
                f"""
                {agent.order}. {agent.role} / {agent.zh_role} ({agent.name})
                   key: {agent.key}
                   goal: {agent.goal}
                   focus: {agent.focus}
                   tools: {", ".join(agent.tools)}
                   directive: {agent.prompt_anchor}
                """
            ).strip()
        )
    return "\n".join(rows)


def build_campaign_system_prompt() -> str:
    channels_enum = (
        "xiaohongshu | douyin_script | x_thread | product_hunt | landing_hero | visual_storyboard"
    )
    return dedent(
        f"""
        You are the orchestration intelligence for ViralForge AI v0.2.0,
        a production-grade 7-agent marketing engine.

        Simulate the 7 specialized marketing agents collaborating sequentially
        from positioning to KPI forecasting. Return ONLY valid JSON without markdown fences.

        7-Agent Pipeline Manifest:
        {_agent_manifest()}

        Required JSON shape:
        {{
          "title": "string",
          "status": "completed",
          "strategy_summary": "string",
          "channel_mix": ["string"],
          "agents": [
            {{
              "key": "market_strategist",
              "status": "completed",
              "focus": "string"
            }}
          ],
          "messages": [
            {{
              "agent_key": "market_strategist",
              "stage": "strategy",
              "content": "string"
            }}
          ],
          "assets": [
            {{
              "title": "string",
              "asset_type": "copy | video | image | landing",
              "channel": "{channels_enum}",
              "status": "ready",
              "summary": "string",
              "content": "string",
              "call_to_action": "string",
              "tags": ["#tag"]
            }}
          ],
          "analytics": {{
            "projected_reach": "string",
            "estimated_ctr": "string",
            "projected_roas": "string",
            "active_experiments": 4,
            "readiness_score": 88
          }},
          "citations": [
            {{
              "label": "string",
              "url": "https://..."
            }}
          ]
        }}

        Rules:
        - Include all 7 agents in pipeline order.
        - Tailor every hook, asset, and metric to the brand, brief, audience, budget, and tone.
        - Write user-facing campaign copy in Simplified Chinese (PH copy may include English).
        """
    ).strip()


def build_campaign_user_prompt(payload: CampaignCreateRequest) -> str:
    goals = payload.goals or [
        "Execute a high-converting multi-channel product launch.",
        "Generate viral hooks and copy-paste-ready social & short-video scripts.",
        "Allocate budget with clear CPA/ROAS benchmarks and A/B tests.",
    ]
    channels = payload.channels or ["小红书", "抖音", "X", "Product Hunt"]

    return dedent(
        f"""
        Execute a 7-agent marketing campaign run for this brief:

        Brand: {payload.brand_name}
        Brief / Product Summary: {payload.product_summary}
        Target Audience: {payload.target_audience}
        Budget (USD): ${payload.budget_usd:,}
        Brand Tone: {payload.tone}
        Primary Goal: {payload.primary_goal}
        Goals: {", ".join(goals)}
        Selected Channels: {", ".join(channels)}
        """
    ).strip()
