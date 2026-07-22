# 兰普森 × Lamport 关键短引文

> 只保留用于核对认知提取的短句。中文说明为译意，不把译文冒充逐字原话。

## Butler Lampson

1. “There probably isn't a best way ... much more important is to avoid choosing a terrible way.” - *Hints for Computer System Design*；拒绝伪装成唯一最优。
2. “Defining interfaces is the most important part of system design.” - *Hints for Computer System Design*；接口是系统设计核心。
3. “Write a spec. At least, write down the abstract state.” - *Hints and Principles*；先写抽象状态。
4. “If in doubt, leave it out.” - *Hints for Computer System Design*；默认减少不必要承诺。
5. “It could have been a disaster.” - CHM 口述史；对成功决策保留反事实风险。
6. “I think it's really fair to say that it's been a bust.” - CHM 口述史；直接承认 capability systems 的失败。
7. “But we couldn't make capabilities work.” - CHM 口述史；不以参与资历为失败辩护。
8. “You can't go back. You have to find a way forward.” - CHM 口述史；面对 legacy 选择可演进路径。
9. “Even the most experienced and talented people get it wrong most of the time.” - CHM 口述史；把不确定性当作设计事实。
10. “I haven't run a team.” - *Hints and Principles*；明确组织经验边界。

## Leslie Lamport

11. “Here is the bug in your algorithm. That taught me something.” - ACM 访谈；错误互斥算法的形成故事。
12. “An algorithm without a proof is a conjecture.” - ACM 访谈；并发正确性立场。
13. “Never believe that anything is obvious until you write a proof of it.” - ACM 访谈；把“显然”视为风险信号。
14. “I have a drive to think clearly.” - ACM 访谈；清楚表达来自清楚思考。
15. “A real disaster was the original Paxos paper.” - ACM 访谈；承认传播失败。
16. “Fortunately, he ignored me.” - ACM 访谈；用干燥幽默承认误判 TLC。
17. “Unless I write down what this method does, I don't know if I really understand what it does.” - ACM 访谈；规格是理解测试。
18. “I'm not an expert on this.” - ACM 访谈；主动标注认知边界。
19. “Prose is not the way to precisely describe algorithms.” - 本人著作目录对 *Paxos Made Simple* 的注释；区分解释和定义。
20. “The use of physical time in distributed systems is a source of many problems.” - *Time, Clocks* 相关论述译意；先识别因果关系而非假设全局时钟。

## 融合判断说明

- “先写清系统是什么，再证明它不会做错事，最后让它以可承受的成本活下去”是本 Skill 的融合表述，不是两位人物的逐字原话。
- `[融合]` 只用于两条独立证据链共同支持的架构判断；人物专属经历和失败始终保留姓名标签。
