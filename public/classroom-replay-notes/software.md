# 软件工程（双语）｜课堂录播笔记

2026–2027 学年第一学期 · 录播清单截至 2026-12-03

已整理 28/36 节 · 已转写 28 节 · 已提取音频 34 节

时间戳从单节录播起点计算。笔记依据语音转写整理，术语、公式和教师强调可按时间点回看。

## 2026-09-03 08:00–08:45 · 专业软件、需求约定与嵌入式系统案例

### 知识点简释

- **软件交付物 · Software Deliverables** · 专业软件包含可执行程序及其运行所需的配置、数据和文档。需求文档把双方对服务和约束的约定变成实现与验收依据。

  A professional software delivery includes executable software and the configuration, data, and documentation needed to deploy, use, and maintain it. Requirements provide a basis for implementation and acceptance.
- **嵌入式控制 · Embedded Control** · 程序读取传感器，按控制逻辑计算输出，再驱动执行器。安全关键设备要考虑异常读数、失效保护与时限。

  Read sensors, apply control logic, and drive actuators. Safety-critical controllers must handle faulty readings, safety limits, and timing deadlines.

### 重点掌握

- `00:03:55` 列出专业软件交付中程序、数据及配套文档承担的作用。
- `00:13:08` 说明需求文档如何记录双方对产品的约定，并为后续实现与验收提供依据。
- `00:21:15` 辨认嵌入式控制系统，并能用设备中的典型例子说明软件和硬件怎样协同。
- `00:27:00` 用教材中的胰岛素泵案例识别传感器、控制器与执行部件的职责。
- `00:38:43` 依据 Web 信息系统案例区分用户界面、业务处理和持久化数据。

### 回看标注

- `00:33:25` **回看板书或课件** · 回看课堂示例中的时序图与状态图，分别找出它们表达的行为。
- `00:44:57` **例题或操作** · 沿教材架构图追踪从 Web 界面到数据库的请求。

## 2026-09-03 08:50–09:35 · 案例架构、软件工程伦理与过程模型

### 知识点简释

- **案例系统与边界 · Case Study Systems and System Boundaries** · 系统上下文图标出系统和外部参与者或服务。嵌入式控制、信息管理与数据收集的主要约束不同，边界划分也随之变化。

  A system context diagram shows the system and the people or services outside it. Each connection across the boundary should make responsibilities and data flow clear.
- **工程伦理 · Software Engineering Ethics** · 保密、胜任、知识产权和避免滥用是常见的专业责任。涉及安全时，应记录风险并按职责报告。

  Professional responsibilities include confidentiality, competence, respect for intellectual property, and avoidance of computer misuse. Document safety risks and raise them through the appropriate channels.

### 重点掌握

- `00:02:29` 根据上下文和架构图判断系统的边界，以及它与外部系统交换的服务或数据。
- `00:04:53` 比较嵌入式控制、信息管理、数据收集和在线学习四类教材案例。
- `00:12:12` 说明软件工程职业责任中的胜任能力、保密、知识产权以及防止滥用。
- `00:23:17` 区分描述活动组织方式的过程模型和评价组织能力的成熟度模型。
- `00:40:12` 根据流程图辨认增量模式的迭代与逐步交付。

### 回看标注

- `00:06:39` **回看板书或课件** · 回看教材框图，标出各子系统的职责与接口。
- `00:45:40` **例题或操作** · 按教材选型题比较不同模型的适用范围，并给出选择理由。

## 2026-09-07 15:35–16:20 · 过程模型选型、软件复用与开发活动

### 知识点简释

- **瀑布与增量开发 · Waterfall and Incremental Development** · 瀑布式过程强调阶段计划和文档审查。增量开发让一部分可用能力较早进入验证和反馈循环。

  The waterfall model organizes work into planned phases and formal reviews. Incremental development builds and validates usable capabilities in stages, allowing earlier feedback.
- **基于复用的开发 · Reuse-Oriented Development** · 先评估现有组件或服务是否适用，再调整需求、配置组件并实现缺失部分。需核对接口、许可证与依赖。

  Assess reusable components or services, adjust requirements where appropriate, configure what is available, and implement missing functionality. Check interfaces, licenses, and dependencies.

### 重点掌握

- `00:06:31` 比较瀑布与增量开发在需求稳定性、反馈和审查方面的适用条件。
- `00:11:45` 解释基于复用的开发如何配置现成软件、开发缺失能力，再集成可交付系统。
- `00:29:05` 列出软件规格、设计实现、确认和演化等基本活动。
- `00:39:38` 区分架构、接口、组件及数据库设计需要考虑的对象与平台约束。
- `00:44:58` 说明软件过程中的验证与确认分别用于检查什么。

### 回看标注

- `00:17:45` **例题或操作** · 在大型系统、嵌入式系统和关键系统示例中找出约束条件，解释流程选型。
- `00:23:42` **例题或操作** · 用教务系统的例子区分配置既有产品、编写新功能与集成接口。

## 2026-09-07 16:25–17:10 · 验证与确认、变更应对及过程改进

### 知识点简释

- **验证与确认 · Verification and Validation (V&V)** · 验证（verification）检查产品是否符合规格，确认（validation）检查产品能否满足实际使用需要。

  Verification checks whether the product conforms to its specification. Validation checks whether it meets the needs of its intended users.
- **原型与过程改进 · Prototyping and Process Improvement** · 原型用于尽早检验模糊需求和交互设想。过程改进从测量与分析开始，实施改动后再比较效果。

  Prototypes help clarify uncertain requirements and interactions. Process improvement starts with measurement and analysis, then compares outcomes against a baseline after a change.

### 重点掌握

- `00:01:14` 区分验证产品是否满足规格与确认产品是否满足使用者需要。
- `00:06:32` 按系统测试和用户验收测试的目标与参与者区分两者。
- `00:16:54` 解释预先发现变更和降低变更成本是两种不同的应对思路。
- `00:24:28` 为原型确定验证目标，说明抛弃式原型与逐步交付用户可用增量的用途差异。
- `00:34:41` 说明能力成熟度模型如何评价组织的软件过程，并描述过程改进要解决的典型问题。

### 回看标注

- `00:24:28` **回看板书或课件** · 对照原型过程图，按先明确目标、再设计实现和评价的顺序复述。
- `00:30:07` **易错提醒** · 比较原型与增量交付的图，核对何时得到用户可用的中间版本。

## 2026-09-14 15:35–16:20 · 软件过程模型与敏捷开发原则

### 知识点简释

- **敏捷原则 · Agile Principles** · 以可工作的软件和频繁反馈推进，安排客户参与并允许需求调整。是否适合还取决于团队、合同和关键性约束。

  Deliver working software frequently, involve customers, and adapt to changing requirements. Match the process to team needs, contractual obligations, and system criticality.
- **增量交付 · Incremental Delivery** · 每个增量交付一组完整可用的能力，并让使用反馈影响后续优先级。

  Deliver a complete, usable subset of functionality in each increment. Use feedback from real use to prioritize subsequent increments.

### 重点掌握

- `00:02:18` 说明瀑布模型依赖预先规划的过程，以及需求稳定、系统关键性和审查要求对选型的影响。
- `00:02:43` 区分增量交付与一次性交付，并说明增量开发如何应对需求变化。
- `00:03:41` 解释 COTS 的复用方式，并能将基于现成软件的集成与自行开发相比较。
- `00:04:10` 按需求规格、开发、验证和演化说明软件过程的基本活动。
- `00:20:36` 从客户参与、增量交付、重视人员、适应变化和保持简洁说明敏捷开发原则。

### 回看标注

- `00:14:21` **回看板书或课件** · 并排比较教材的传统与敏捷开发流程图，找出计划与反馈各在何时发挥作用。
- `00:27:07` **例题或操作** · 用教材第 64 页的实践表逐项对照第 62 页的敏捷原则。

## 2026-09-14 16:25–17:10 · 重构、测试先行、结对编程与 Scrum

### 知识点简释

- **测试驱动开发与重构 · Test-Driven Development (TDD) and Refactoring** · 先写能失败的测试，再写够用的实现，最后改善结构，并用已有测试检查可观察行为。

  Write a failing test, make the smallest change that passes it, then refactor and rerun the tests to check that observable behavior is preserved.
- **结对与 Scrum · Pair Programming and Scrum** · 结对让两人共同完成并实时审查一项开发任务。Scrum 用短周期检查成果、调整待办并回顾协作。

  In pair programming, two developers work together on the same task and review each other’s decisions in real time. Scrum uses Sprints to inspect increments and adapt both the product and the team’s work.

### 重点掌握

- `00:01:22` 从函数和类的例子识别重构操作，并说明重构要保持哪些外部行为。
- `00:05:33` 叙述测试先行开发中先写测试、再实现代码的顺序，并说明测试能澄清需求的哪些细节。
- `00:23:54` 分析结对编程在知识共享和持续检查方面的作用，指出影响成效的人员搭配与项目情境。
- `00:37:21` 区分 Scrum Master 保护团队专注与产品负责人维护产品优先级的职责。
- `00:41:36` 用成员离开时的知识交接案例说明结对编程与团队连续性的关系。

### 回看标注

- `00:14:12` **易错提醒** · 回看老师讨论测试是否完备的段落，列出需要额外考虑的遗漏路径。
- `00:32:19` **例题或操作** · 对照教材 62 页与 71 页，将 Scrum 两种角色的职责联系到敏捷原则。

## 2026-09-17 08:00–08:45 · 敏捷实践、Scrum 与需求工程

### 知识点简释

- **Scrum 职责 · Scrum Accountabilities** · 产品负责人通过排序产品待办项来管理价值。Scrum Master 帮助团队有效运用 Scrum 并推动障碍消除。

  The Product Owner maximizes product value and orders the Product Backlog. Developers plan Sprint work and create an Increment. The Scrum Master helps the team use Scrum effectively and causes impediments to be removed.
- **用户故事 · User Stories** · 从用户角色出发描述目标与价值，可以配验收条件，并通过讨论补足交互细节。

  State who wants a capability, what they want to do, and why it matters. Discuss the details and define acceptance criteria.

### 重点掌握

- `00:06:31` 说明用户故事、重构、测试驱动开发和结对编程各自承担的作用。
- `00:14:36` 区分产品负责人与 Scrum Master 的职责，分别说明需求优先级与团队协作由谁推动。
- `00:18:18` 结合系统要求、团队能力和组织文化判断敏捷方法的适用条件。
- `00:32:33` 说明需求工程同时识别系统服务与约束，并能列举需求提取的方法。
- `00:37:51` 区分用户需求与系统需求这两个细化层次，再区分功能与非功能两种需求类别。

### 回看标注

- `00:07:29` **回看板书或课件** · 列出用户故事可能遗漏的隐性前提，并尝试用访谈确认。
- `00:41:24` **例题或操作** · 对照教材中的心理健康系统案例，找出一条用户需求是如何细化成多条系统需求的。

## 2026-09-17 08:50–09:35 · 功能与非功能需求、需求层次及歧义

### 知识点简释

- **功能与非功能需求 · Functional and Non-Functional Requirements** · 功能需求描述系统提供哪些服务。非功能需求约束系统或开发过程，可通过时间、容量或安全指标写得可检验。

  Functional requirements specify the services or behaviors a system provides. Non-functional requirements set constraints such as response time, capacity, or security, with measurable criteria where possible.
- **用户需求与系统需求 · User Requirements and System Requirements** · 用户需求用利益相关者能理解的方式说明目标，系统需求进一步明确输入、输出、异常和约束。

  User requirements explain goals in language stakeholders understand. System requirements specify the inputs, outputs, constraints, and exception behavior needed to implement and verify those goals.

### 重点掌握

- `00:06:01` 从案例中识别功能需求，能用输入、服务和输出描述系统具体能做什么。
- `00:09:28` 比较面向客户与最终用户的用户需求，以及面向开发者的详细系统需求。
- `00:23:38` 区分非功能层面的访问约束和用来实现它的身份识别与授权功能。
- `00:29:31` 检查功能需求是否精确、完整和一致，能写出可判断是否满足的表述。
- `00:40:53` 从产品自身的性能、可靠性及安全等角度识别非功能需求。

### 回看标注

- `00:26:39` **易错提醒** · 回看检索功能案例，标出同一句需求在用户和开发者处产生歧义的位置。
- `00:44:18` **回看板书或课件** · 回看非功能需求分类，核对隐私和安全示例各约束了什么。

## 2026-09-21 15:35–16:20 · 需求获取、访谈观察与场景

### 知识点简释

- **需求获取 · Requirements Elicitation** · 访谈可以了解显性需求，现场观察可以发现用户未说出口的日常工作规则、例外与变通方式。

  Use interviews to uncover stated needs and observation to identify tacit rules, exceptions, and workarounds. Confirm the findings with the relevant stakeholders.
- **场景 · Requirements Scenarios** · 用具体情境写清初始状态、正常流程、异常流程和结束状态，以发现遗漏需求。

  A concrete scenario describes the initial state, the normal flow, alternatives and exceptions, and the end state. Walking through each path helps uncover missing requirements.

### 重点掌握

- `00:02:41` 区分功能需求中的服务与非功能需求中的系统约束。
- `00:04:07` 说明用户需求与系统需求如何逐步细化到需求规格。
- `00:12:20` 区分需求发现、分类与组织、优先级与协商及需求规格化等活动。
- `00:20:36` 比较开放式与封闭式访谈，并说明现场观察如何发现实际工作中的隐性规则。
- `00:32:27` 把非正式用户故事改写为场景，写清初始条件、正常流程、异常和结束状态。

### 回看标注

- `00:24:22` **例题或操作** · 在观察案例中标出正式规定与实际工作方式之间的差异。
- `00:42:46` **回看板书或课件** · 对照用户故事与场景，标出哪些背景信息可以从流程描述中省略。

## 2026-09-21 16:25–17:10 · 需求规格、用例描述与需求验证

### 知识点简释

- **结构化规格 · Structured Requirements Specification** · 统一字段记录触发条件、输入、处理、输出和异常。每一条强制要求都应能追踪到一个明确的验证条件。

  Use a standard form for triggers, inputs, processing, outputs, and exceptions. Give each mandatory requirement an identifier and a verifiable acceptance condition.
- **用例描述 · Use Case Description** · 用例图显示参与者和服务关系，配套文字解释前置条件、主成功流程、备选流程及后置条件。

  A use case diagram identifies actors and their goals. The accompanying text covers the trigger, preconditions, main success scenario, alternative flows, and postconditions.

### 重点掌握

- `00:01:19` 用用例图表示系统向参与者提供的服务，并标出系统边界。
- `00:03:45` 按课堂准则写自然语言需求，统一格式，区分强制与期望项，突出关键词并说明依据。
- `00:19:26` 按结构化模板为用例填写前置条件、动作和后置条件。
- `00:42:00` 解释为什么需求规格要在进入设计与实现前验证，并识别购买决策者与使用者的需求差异。

### 回看标注

- `00:26:47` **例题或操作** · 回看胰岛素泵案例，用血糖当前值和变化趋势解释触发条件。
- `00:30:56` **回看板书或课件** · 对照第 110 页的示例，为图上的每个用例补齐结构化说明。

## 2026-10-12 15:35–16:20 · 需求验证、系统边界与活动图

### 知识点简释

- **需求检查 · Requirements Validation Checks** · 逐条检查有效性、一致性、完整性、可行性与可验证性。例如把「响应要快」换成可测试的延迟和负载条件。

  Check requirements for validity, consistency, completeness, realism, and verifiability. Replace vague terms such as “fast” with measurable thresholds and load conditions.
- **系统边界与活动图 · System Boundaries and Activity Diagrams** · 系统边界确定职责范围。活动图用动作、决策和并行节点表示流程，泳道标明角色或系统各自执行的动作。

  A system boundary defines the scope of responsibility. An activity diagram shows actions, decisions, and concurrent flows. Swimlanes assign actions to roles or systems.

### 重点掌握

- `00:03:29` 区分描述系统服务的功能需求和约束整体表现的非功能需求。
- `00:05:25` 用有效性、一致性、完整性、可行性和可验证性检查需求表述。
- `00:11:35` 说明上下文、交互、结构和行为四种视角各自回答的问题。
- `00:33:23` 根据系统边界判断功能归属，再用活动图泳道表达系统和外部角色的分工。
- `00:38:02` 用决策节点表示业务分支，按条件补齐每条可能路径。

### 回看标注

- `00:22:34` **回看板书或课件** · 对照课堂讨论，核对用于沟通和用于正式规格说明的模型分别需要多高的准确性和完整性。
- `00:38:02` **例题或操作** · 按心理健康系统案例重画决策分支，并核对各节点的进出路径。

## 2026-10-12 16:25–17:10 · 用例、时序、类图与状态图

### 知识点简释

- **用例、时序与类图 · Use Cases, Sequence Diagrams, and Class Diagrams** · 用例确定参与者目标，时序图描述对象交换消息的先后，类图表示类及其关联、继承和多重性。

  Use cases identify actor goals. Sequence diagrams order messages between participants. Class diagrams show classes, associations, inheritance, and multiplicity.
- **状态机图 · State Machine Diagram** · 用事件和守卫条件表达对象如何从一个有效状态转到另一个状态，适合描述同一事件在不同状态下的反应。

  Show an object’s states and the transitions triggered by events. A guard condition determines whether the transition can occur.

### 重点掌握

- `00:04:58` 把用例识别为系统对外提供的一项服务，并能划分系统边界。
- `00:11:13` 为心理健康系统中的用例写结构化描述，再用时序图表达对象间的交互顺序。
- `00:27:12` 从医疗案例中的实体关系确定类关联的多重性，并区分一对多与多对多。
- `00:44:56` 区分状态内动作、进入状态时的动作和退出状态时的动作。

### 回看标注

- `00:30:11` **回看板书或课件** · 回看 UML 类框中的名称、属性、操作及可见性标记。
- `00:33:04` **回看板书或课件** · 对照图例区分表示聚合与组合的空心菱形和实心菱形。

## 2026-10-15 08:00–08:45 · 系统建模图示、异常状态与模型驱动工程

### 知识点简释

- **建模视角 · System Modeling Perspectives** · 上下文模型看边界，交互模型看用户或对象间的协作，结构模型看组成关系，行为模型看动态变化。

  Context models show boundaries, interaction models show collaboration, structural models show how parts are organized, and behavioral models show how the system changes over time.
- **异常状态与模型驱动 · Exception Handling and Model-Driven Engineering** · 将超时、断线等例外写成有触发条件的迁移。模型驱动工程还要求模型足够精确，能用于转换或生成实现。

  Model timeouts and disconnections with explicit events, guards, and recovery transitions. Models used for transformation or code generation must define their states, types, and constraints precisely.

### 重点掌握

- `00:03:26` 比较系统上下文、交互、结构与行为模型，说明活动图、用例图、时序图、类图和状态图分别回答什么问题。
- `00:09:42` 用活动图的泳道分出心理健康系统与监管系统的职责，并能根据动作描述编写用例。
- `00:18:01` 读懂时序图中对象名与类名的写法，再用类图的泛化关系区分父类与子类。
- `00:27:05` 把复杂行为分解为子状态，并确认细化后的子图与外部事件及异常路径仍相容。

### 回看标注

- `00:03:56` **回看板书或课件** · 对照心理健康诊所案例的上下文图与活动图，核对两张图表达的边界和细节。
- `00:12:10` **回看板书或课件** · 标出心理健康系统用例图中的参与者和椭圆，再用动词写每个服务的名称。
- `00:30:58` **教师明确强调** · 在洗衣机状态图中补上运行中断和报错等异常转换。
- `00:36:04` **回看板书或课件** · 模型驱动工程按课堂要求作概念了解，回看它如何用模型支撑后续开发。

## 2026-10-15 08:50–09:35 · 模型驱动工程、架构决策与 4+1 视图

### 知识点简释

- **平台无关模型 · Platform-Independent Model (PIM)** · 先用平台无关模型表达业务和结构，再映射为考虑目标框架、数据类型和运行约束的平台特定模型。

  Describe business rules and structure independently of a target platform. Map them to a platform-specific model (PSM) that accounts for framework, data type, and runtime constraints.
- **4+1 视图 · 4+1 Architectural View Model** · 逻辑、进程、开发和物理视图分别关注功能结构、运行并发、代码组织与部署，场景串联并检验前四种视图。

  The logical, process, development, and physical views cover functional structure, runtime concurrency, code organization, and deployment. Scenarios connect and exercise all four views.

### 重点掌握

- `00:02:32` 解释模型驱动工程中平台无关模型的用途，以及生成代码时目标平台带来的约束。
- `00:03:41` 说明架构设计如何连接需求分析与设计实现，以及为何应在架构层面考虑性能和安全等非功能需求。
- `00:36:43` 比较组件粒度对性能和可维护性的取舍，并解释冗余备份对可靠性和安全性的不同影响。
- `00:39:18` 区分逻辑、进程、开发及物理视图各自面向的问题。
- `00:40:12` 解释 4+1 中的「+1」为何是场景或用例，并说明多个视图如何从不同角度共同描述系统。

### 回看标注

- `00:02:32` **回看板书或课件** · 对照模型转换图，追踪从平台无关模型到目标平台代码的步骤。
- `00:37:57` **回看板书或课件** · 重新梳理备份、数据一致性和安全性的课堂例子，写出需要权衡的条件。
- `00:41:38` **待核对** · 在教材第 160 页的图下注出「4+1」中用例承担的角色。

## 2026-10-19 15:35–16:20 · 架构模式选型、MVC、分层与仓库

### 知识点简释

- **MVC · Model–View–Controller (MVC)** · 模型管理应用状态和规则，视图负责呈现，控制器处理输入并协调操作。多种视图可共享同一个模型。

  The model manages application state and rules, the view presents information, and the controller handles input and coordinates actions. Multiple views may share one model.
- **分层与仓库 · Layered and Repository Architectures** · 分层按职责组织依赖。仓库模式让独立组件围绕共享数据存取，便于集成，但仓库的模式、性能和可用性会影响全局。

  A layered architecture organizes responsibilities and dependencies into levels. A repository architecture lets independent components share a data store, making its schema, performance, and availability system-wide concerns.

### 重点掌握

- `00:02:57` 说明架构设计如何把需求传到详细设计及实现，并区分通用架构模式与面向特定领域的应用架构。
- `00:11:49` 说明 MVC 如何支持同一数据的多种展示，并用动态网页案例对应模型、视图和控制器。
- `00:32:03` 分析分层对模块化与并行开发的帮助，再说明划分不当或请求穿过多层时可能产生的开销。
- `00:39:59` 说明仓库模式如何让组件共享数据，并识别集中式仓库的单点故障风险。
- `00:44:13` 从运行时连接图中识别客户端、服务进程和可能的多实例关系。

### 回看标注

- `00:06:28` **教师明确强调** · 回看选型图，标出架构模式、应用架构和非功能需求各自参与决策的位置。
- `00:16:40` **例题或操作** · 按动态网页示例追踪一次请求从控制器到数据再到刷新视图的路径。
- `00:41:22` **回看板书或课件** · 比较 MVC、分层和仓库的适用条件及各自的代价。

## 2026-10-19 16:25–17:10 · 客户端–服务器、管道–过滤器和应用架构

### 知识点简释

- **客户端–服务器 · Client–Server Architecture** · 客户端通过网络向服务端请求功能。拆分服务时可按工作负载选择接口、部署和容量，例如视频流与图片读取。

  Clients request services over a network. Use workload characteristics to decide how to split services and choose their interfaces, deployment, and capacity.
- **管道–过滤器 · Pipe-and-Filter Architecture** · 每个过滤器做一步数据变换，管道传递中间结果，适合可分阶段处理且数据格式明确的任务。

  Each filter transforms its input and sends intermediate results along a pipe. The pattern suits staged processing with well-defined data formats.

### 重点掌握

- `00:02:07` 从带宽和连续播放的需求解释媒体库案例为何为视频和图片安排不同服务。
- `00:04:59` Client-Server架构的核心特点：分布式架构（Distributed），每个Client独立访问服务器，无需知道具体位置。
- `00:07:07` Client-Server架构的缺点：单点失效（单个服务故障导致整个系统不可用）和性能预测困难（用户量波动导致系统负载难以预估）。
- `00:11:48` Pipe and Filter架构：适合批处理和嵌入式系统，通过管道（Pipeline）和过滤器（Filter）逐层处理数据，交互性低。
- `00:14:18` 解释仓库架构通过中心数据存储共享信息的方式，并说明模块与数据存储的依赖。
- `00:32:33` 对照通用应用架构和患者信息管理实例，识别各层职责以及数据层的具体化。

### 回看标注

- `00:02:07` **回看板书或课件** · 回看媒体库图例，按教材图标出目录服务、媒体数据服务与客户端。
- `00:04:59` **回看板书或课件** · 回看教材168页，理解Client-Server架构的分布式特点。注意：每个Client独立访问服务器，无需知道具体位置。在分布式架构中，单点失效和性能预测困难是主要缺点。
- `00:11:48` **回看板书或课件** · 回看管道–过滤器的图例，标出处理步骤、传递的数据和接口。
- `00:44:25` **回看板书或课件** · 回看语言处理系统图，识别哪些组件依赖共同的表示或数据。

## 2026-11-09 15:35–16:20 · 架构模式选型与面向对象设计流程

### 知识点简释

- **架构模式选型 · Architectural Pattern Selection** · 从主导约束出发选择结构。共享数据、交互界面、跨网络服务或顺序数据变换可能推动不同模式。

  Choose patterns based on dominant constraints such as shared data, user interaction, network distribution, or staged transformation. Show each component and connector and explain the trade-offs.
- **面向对象设计步骤 · Object-Oriented Design Activities** · 确定上下文和交互后，识别对象和职责，画出关键静态与动态模型，再定义可独立使用的接口。

  Define the context and external interactions, design the architecture, identify key objects, develop static and dynamic models, and specify interfaces.

### 重点掌握

- `00:04:05` 解释架构设计如何承接需求并约束实现，以及接口划分如何影响后续修改和复用。
- `00:06:16` 区分 MVC、分层、仓库、客户端–服务器和管道–过滤器的职责划分及适用场景。
- `00:30:01` 针对远程监控案例解释哪些职责适合分层，以及哪些交互适合以客户端–服务器组织。
- `00:40:42` 说明确定架构后如何识别当前系统的对象类，并将候选对象与领域和系统职责对应。

### 回看标注

- `00:08:22` **回看板书或课件** · 对照 MVC 图例，标出模型、视图与控制器的职责，以及视图从何处取得展示数据。
- `00:11:21` **回看板书或课件** · 回看分层结构图并标出各层提供的服务。
- `00:13:09` **回看板书或课件** · 在客户端–服务器图例中标出网络请求路径，并定位潜在单点故障。
- `00:15:40` **回看板书或课件** · 回看管道–过滤器的输入输出接口，说明保持接口一致时如何替换过滤器。

## 2026-11-09 16:25–17:10 · 气象站用例、对象识别与设计模型

### 知识点简释

- **气象站的对象识别 · Object Identification in a Weather Station** · 从用例中的数据、设备和消息推导气象站、传感器、汇总数据等候选对象，再根据职责与生命周期选择类。

  Derive candidate objects from use cases, devices, data, and messages. Select classes such as sensors and weather data based on their responsibilities and lifecycles.
- **设计模型衔接 · Consistency Across Design Models** · 用例描述服务，时序图分配消息给对象，类图保存结构和方法签名。检查时序消息是否由接收对象的接口承担。

  Use cases describe services, sequence diagrams assign messages to objects, and class diagrams capture structure and operations. Check that each receiving interface supports the messages it receives.

### 重点掌握

- `00:01:53` 用用例图（use case diagram）表示气象站与外部参与者的交互，能标出系统边界并区分人员与外部系统。
- `00:05:01` 给图中的用例配套结构化描述，写清参与者及气象站所提供的服务。
- `00:07:19` 按职责分解气象站的子系统，说明数据采集、通信、汇总及故障管理如何配合。
- `00:13:50` 用生产者–消费者模式说明传感器采集的数据如何经通信链路流向汇总模块。
- `00:15:19` 从文本语法、领域中的实体和用例三个入口识别候选对象，并判断它们能否抽象成类。
- `00:29:05` 用状态图表达采集、汇总和发送之间的转换，明确触发事件及转换顺序。

### 回看标注

- `00:01:53` **回看板书或课件** · 回看教材186页第二段，理解stick figure的含义及系统边界划分规则（用户/系统）
- `00:03:15` **回看板书或课件** · 回看气象站向中央气象台汇报天气的用例，核对边界两侧的职责。
- `00:15:19` **回看板书或课件** · 回看教材189页，分析Weather Station用例图中对象识别方法（语法语义、有形实体、用例图）
- `00:23:30` **回看板书或课件** · 对照教材时序图，辨认调用、返回和不同箭头样式的含义。
- `00:40:11` **回看板书或课件** · 回看观察者模式的类图，标出抽象角色和具体实现之间的关系。

## 2026-11-12 08:00–08:45 · 气象站设计、软件复用与配置管理

### 知识点简释

- **异步消息 · Asynchronous Messaging** · 中央端发出请求后可继续联系其他站点，稍后再处理返回。需用请求标识关联回复，并定义超时和重试。

  A sender can continue working after sending a request. Correlate replies with request identifiers and define timeout, retry, and duplicate-handling behavior.
- **配置管理 · Software Configuration Management (SCM)** · 统一管理版本、变更、构建及发布基线，标明可执行产物对应的源码、依赖与配置。

  Manage versions, changes, builds, and release baselines. Record the source revision, dependencies, and build settings associated with each release artifact.

### 重点掌握

- `00:05:34` 用野外气象站案例画系统上下文，先定系统边界，再列出中央气象台、卫星和远程控制等外部交互方。
- `00:12:18` 根据气象站与中央系统的一对多关系解释异步消息，说明中央系统为何可在收到某站回复前继续联系其他站点。
- `00:15:40` 解释组件与系统同时迭代时配置管理的作用，并区分版本管理、构建、发布和变更处理。
- `00:40:05` 区分架构或设计模式的复用与代码复用，列举使用函数库、自建组件和集成现成组件的做法。
- `00:43:37` 比较 GPL、LGPL 与 BSD 许可证在使用和分发中的约束，说明引入开源代码前需要核对哪些许可条件。

### 回看标注

- `00:08:57` **回看板书或课件** · 核对气象站上下文图的系统边界、服务和交互对象。
- `00:27:05` **教师明确强调** · 回看配置管理图，并对照图里的版本管理与发布管理术语。
- `00:33:15` **例题或操作** · 沿着问题记录和变更管理的关系，复述从发现问题到提出变更的流程。

## 2026-11-12 08:50–09:35 · 开发、发布和用户测试

### 知识点简释

- **开发测试与发布测试 · Development Testing and Release Testing** · 开发者进行单元、组件和系统测试。发布测试把集成后的版本与规格对照，常从外部观察其行为。

  Development testing includes unit, component, and system tests. Release testing evaluates the integrated release against its specification, often through externally observable behavior.
- **用户测试 · User Testing** · 目标用户或客户在真实工作场景评估系统。验收测试用于决定是否接收交付。

  Users or customers evaluate the system in realistic workflows. Acceptance testing uses agreed criteria to decide whether to accept delivery.

### 重点掌握

- `00:03:22` 开发测试（development testing）：开发者在开发阶段进行，目标是从小单元（unit）到完整系统逐步测试，覆盖单元、组件和系统级别
- `00:04:43` 发布测试（release testing）：测试部门在系统集成测试后执行，目标是黑盒测试完整系统，对照需求规格说明书
- `00:05:11` 用户测试（user testing）：用户在实际平台运行中测试，目标是验证软件在真实环境中的表现
- `00:06:08` 测试驱动开发（Test-Driven Development）：先编写测试用例，再开发代码，适用于敏捷开发

### 回看标注

- `00:07:05` **回看板书或课件** · 回看教材第215-216页：静态测试（inspection）与动态测试（testing）的对比，理解其互补性及应用场景（如静态审查代码、需求文档等）
- `00:08:24` **回看板书或课件** · 回看教材第219页：野外气象站案例，理解单元测试（unit testing）的测试对象（属性、方法、状态）及测试流程
- `00:12:25` **回看板书或课件** · 回看教材第221页：等价类划分法（equivalence partitioning）的定义与应用，用于设计测试用例

## 2026-11-16 15:35–16:20 · 确认、静态检查与接口测试

### 知识点简释

- **静态检查与动态测试 · Static Inspection and Dynamic Testing** · 静态检查通过阅读代码、模型或文档发现问题。动态测试执行软件并观察实际行为，适用于运行时和性能特征。

  Static inspection examines code, models, or documents without executing the software. Dynamic testing runs the software to observe its behavior and performance.
- **接口测试 · Interface Testing** · 面向参数、共享状态或消息约定设计测试，覆盖误用、异常值、调用顺序、并发与超时。

  Test the parameter, shared-state, and message contracts of an interface. Include misuse, invalid inputs, incorrect call order, concurrent access, and timeouts.

### 重点掌握

- `00:04:40` 用软件确认（validation）检查是否满足用户真实需要，并与以暴露缺陷为目标的测试活动区分。
- `00:05:05` 区分静态检查（inspection）和动态测试。静态检查通过阅读相关文档或代码查找缺陷，无需执行程序。
- `00:07:46` 单元测试（Unit Testing）：针对面向对象的最小单元（class）进行白盒测试，需覆盖属性、方法、状态变化
- `00:11:30` 接口测试（Interface Testing）：四类接口（参数、共享内存、生产者、消费者），常见错误包括参数误用、时序错误
- `00:25:55` 测试原则：极端值测试、等价类划分、组合测试、回归测试

### 回看标注

- `00:04:14` **回看板书或课件** · 回看课件224页：接口错误类型（参数误用、时序错误、接口误解）的案例分析（如二分查找需有序数组）
- `00:28:48` **回看板书或课件** · 回看时序图：气象站系统交互流程（数据汇总→卫星传输→中央气象台）

## 2026-11-16 16:25–17:10 · 需求驱动测试、性能测试与用户验收

### 知识点简释

- **需求驱动测试 · Requirements-Based Testing** · 从需求或用户故事派生测试。例如过敏警告需要分别验证无过敏、包含过敏药物和有权限确认例外的流程。

  Derive traceable test cases from requirements or user stories. For an allergy alert, test when no allergy applies, when the drug triggers a warning, and when an authorized user overrides it.
- **性能与验收 · Performance and Acceptance Testing** · 性能测试在可重复的负载下测响应时间、吞吐量和资源。验收按客户约定的场景与通过标准作决定。

  Performance testing measures latency, throughput, and resource use under a defined workload. Acceptance testing checks the workflows and passing criteria agreed with the customer.

### 重点掌握

- `00:02:43` 测试部门从需求规格说明书出发进行黑盒测试，需区分敏捷开发中使用非正式的Story（场景）与正式需求文档两种情况
- `00:04:02` 基于需求的测试案例设计：医生过敏场景需覆盖5种测试用例（正常无过敏、单药过敏、多药过敏、组合药过敏、高权限忽略警告）
- `00:13:25` 敏捷开发中通过用户故事（Story）提取测试用例，需确保覆盖核心功能（如数据库访问、加密解密、健康提醒）
- `00:25:04` 性能测试需在目标环境模拟真实负载，找到系统临界点（非开发平台直接测试）
- `00:26:13` 区分用户测试中的 alpha、beta 和验收测试，并说明验收测试如何帮助客户决定是否接受系统。

### 回看标注

- `00:03:10` **回看板书或课件** · 回看教材232-233页：心理健康诊所案例的测试用例设计（5种正常场景+7种敏捷场景）
- `00:20:25` **回看板书或课件** · 回看教材235-236页：Alpha/Beta测试环境差异（开发平台vs真实用户环境）
- `00:34:20` **回看板书或课件** · 回看教材流程图：用户验收测试（Acceptance Testing）的判定标准与反馈机制

## 2026-11-23 15:35–16:20 · 软件变更、演化与服务阶段

### 知识点简释

- **演化、服务与退役 · Evolution, Servicing, and Phase-Out** · 演化阶段可继续引入新能力。进入服务阶段后通常集中修复和环境适配，最后决定停止运营或迁移。

  Evolution adds or changes capabilities. Servicing focuses on fixes and adaptation. During phase-out, usage continues as changes cease and the team prepares for retirement or migration.
- **变更影响分析 · Change Impact Analysis** · 判断新要求会触及哪些需求、接口、数据和测试，据此估算成本、风险与可安排的版本。

  Identify the requirements, interfaces, data, and tests a change would affect. Use the findings to estimate effort and risk and decide when the change can be released.

### 重点掌握

- `00:02:41` Change is inevitable（变化不可避免）是软件演化（Evolution）的核心驱动力，需掌握变更类型（新需求、业务环境变化、新设比加入）及其对软件结构的影响
- `00:04:32` 软件维护（Maintenance）已演变为软件演化（Evolution），需区分维护种类：1）修复错误（普通维护）；2）新需求迭代（演化）；3）性能优化；4）遗留系统处理（需结合价值评估）
- `00:08:18` 软件演化（Evolution）与服务（Service）的关键差异：Evolution可添加新功能（二次开发），Service仅维持基本运行（无新功能）
- `00:12:27` 软件演化过程（Evolution Process）的三张图逻辑：1）变更需求分析（影响评估）→ 2）变更实现（版本迭代）→ 3）二次开发（需求同步更新）

### 回看标注

- `00:02:41` **回看板书或课件** · 回看教材242页第三段第四行，理解历史数据（Historical data）如何证明软件演化成本占60-90%（需结合实际案例）
- `00:08:18` **回看板书或课件** · 对比Service与Evolution的生命周期：Evolution（持续添加功能）→ Service（仅维持运行）→ Detriment（结构退化）→ Retire（退役）
- `00:12:27` **回看板书或课件** · 理解三张图（245-246页）的逻辑关系：变更需求分析→影响评估→变更实现（含紧急修复场景）
- `00:25:43` **易错提醒** · 紧急修复（Urgent Repair）的副作用：代码与文档不一致导致后续维护成本激增（需同步更新文档+重构）

## 2026-11-23 16:25–17:10 · 遗留系统管理

### 知识点简释

- **遗留系统评估 · Legacy System Assessment** · 从业务价值和系统质量两条轴判断。高价值、低质量的系统通常需要评估改造、重工程或替换的成本和迁移风险。

  Evaluate business value and system quality separately. A legacy system with high business value and low quality may warrant reengineering or replacement, depending on migration costs and risks.
- **保留、重工程、替换与退役 · Legacy System Retention, Reengineering, Replacement, and Retirement** · 继续维护适用于风险可控的系统。需要淘汰时还要迁移历史数据、保留必要访问并处理下游依赖。

  Keep maintaining a valuable system when its risks are manageable. Reengineer useful but hard-to-maintain software, or plan replacement or retirement with data migration and downstream dependencies in mind.

### 重点掌握

- `00:01:18` 遗留系统（Legacy System）的分层架构：硬件层、软件层、数据库层、应用层。分层过多会导致维护成本高、通信量大，通常建议采用四层架构（硬件、操作系统、数据库、应用）
- `00:05:26` 遗留系统处理的四个策略：直接替换（成本高）、维护（仅保运行）、改造（小幅优化）、废弃（无价值）。决策依据是业务价值（Business Value）和质量（Quality）两个指标
- `00:07:27` 业务价值（Business Value）评估：使用频率、支持的业务流程、系统可靠性、输出量。质量（Quality）评估：环境依赖（硬件、操作系统、数据库等）和系统自身（文档、数据一致性）
- `00:14:36` 遗留系统质量评估指标：环境依赖（如硬件稳定性、新旧程度、互操作性）和系统自身（文档同步、数据一致性、变更请求量）
- `00:37:05` 维护的三类：修正型（修复错误）、适应性（环境变化）、完善性（功能优化）。完善性维护占比最高（60%-90%），因遗留系统需求频繁变更，用户主导需求解释权

### 回看标注

- `00:01:46` **回看板书或课件** · 回看教材253页图：遗留系统处理策略的决策矩阵（业务价值 vs 质量）及四种情况的处理方案（保留、改造、废弃、缩减）
- `00:24:15` **回看板书或课件** · 回看教材255-256页：遗留系统质量评估的两个表格（环境依赖和系统自身）
- `00:35:11` **回看板书或课件** · 回看教材257页：维护三类的定义及占比（修正型、适应性、完善性）
- `00:43:43` **回看板书或课件** · 回看教材261页：维护预测问题的五个关键点（系统变更、可维护性、代价）

## 2026-11-26 08:00–08:45 · 软件维护类型、演化流程与发布

### 知识点简释

- **维护分类 · Types of Software Maintenance** · 修正性维护修复缺陷，适应性维护响应环境变化，完善性维护改善功能或性能。预防性改动可降低未来故障和变更成本。

  Corrective maintenance fixes defects, adaptive maintenance responds to environmental changes, perfective maintenance improves functionality or performance, and preventive maintenance reduces future failure or change costs.
- **演化与发布 · Software Evolution and Release Management** · 典型流程从变更申请、影响分析、实现和回归测试走向发布。紧急修补也要补回主版本和可追踪记录。

  Review change requests, assess impact, implement approved changes, run regression tests, and release. Record emergency fixes and bring them back into the main development line.

### 重点掌握

- `00:02:31` 软件演化（Evolution）与维护（Maintenance）的区别：演化是通过变更实现系统改进，而维护是传统说法，演化更强调让系统更好。
- `00:03:26` 软件演化类型：1. 修正性维护（Corrective）- 修复漏洞；2. 适应性维护（Adaptive）- 系统环境变化（如PC迁移到移动端）；3. 完善性维护（Perfective）- 功能增强（如手机软件更新）。
- `00:04:12` 演化过程：识别变更需求 → 提出建议 → 实施变更 → 形成新系统。
- `00:05:31` Release定义：当前版本中可能包含多项工作，根据紧急程度和时间充裕度决定工作量。

### 回看标注

- `00:08:06` **回看板书或课件** · 回看legacy system的四种策略决策图（质量 vs 业务价值）：高价值+高质量 → 继续维护；低价值+低质量 → 抛弃；高价值+低质量 → 替换；低价值+高质量 → 保留。需结合具体场景。
- `00:14:02` **回看板书或课件** · 维护类型占比：完善性维护（>50%）、适应性维护、修正性维护、预防性维护（占比小）。
- `00:24:51` **回看板书或课件** · 复杂度度量指标：1. 数据结构复杂度（时间/空间）；2. 控制结构复杂度（算法）；3. 模块化程度（高内聚、低耦合）。
- `00:39:54` **回看板书或课件** · re-engineering（再工程）与refactoring（重构）区别：1. 时间节点不同（再工程针对已运行系统；重构在开发阶段）；2. 执行主体不同（再工程由维护团队；重构由开发团队）；3. 工作内容不同（再工程包含代码/数据/文档改造；重构仅优化代码）。

## 2026-11-26 08:50–09:35 · 重构与预防性维护

### 知识点简释

- **代码异味 · Code Smells** · 重复代码、过长方法和职责过多的类提示结构可能难维护。可以提取方法、移动职责，再运行测试维护行为。

  Duplicated code, long methods, and classes with too many responsibilities can signal maintainability problems. Refactor the structure and run regression tests to check behavior.
- **预防性维护 · Preventive Maintenance** · 以减少未来风险为目标进行结构改善，例如隔离过时依赖或增加关键回归测试。

  Reduce future maintenance risk while the software still runs correctly. Examples include replacing obsolete dependencies and strengthening key regression tests.

### 重点掌握

- `00:01:42` 重构中发现重复代码，将重复代码提取为独立方法，提升可维护性
- `00:02:44` 方法/类过长时，通过分解为小模块提升可维护性（一页内为宜）
- `00:03:11` 使用多态机制处理相似对象，通过继承实现代码复用（面向对象四大特征之一）
- `00:04:02` 数据封装：将频繁出现的数据对象封装为类属性，提升代码结构清晰度
- `00:05:27` 预防性维护：在代码运行前通过重构预防问题，降低维护成本

### 回看标注

- `00:07:20` **回看板书或课件** · 回看课件第628-630页，理解软件项目管理的三成功标准：按时、按预算、满足需求（质量）；注意区分软件工程与传统项目管理的差异（如软件的非实体性、需求多变性）
- `00:24:19` **回看板书或课件** · 回看教材第629页，理解软件项目管理的差异化原因：软件成本在开发而非材料、需求多变导致一次性开发模式失效、技术快速迭代使经验过时

## 2026-11-30 15:35–16:20 · 项目目标、风险管理流程与应对

### 知识点简释

- **项目管理目标 · Project Management Objectives** · 利用范围、时间、成本和质量约束做取舍。工作量是投入的人时，工期还受流程依赖和团队协作限制。

  Balance scope, schedule, cost, and quality. Effort measures person-time, while elapsed duration also depends on task dependencies and coordination.
- **风险管理 · Risk Management** · 识别风险并评估概率和影响，为重要风险指定预防措施、应急方案、负责人和监控信号。

  Identify risks, assess their likelihood and impact, and assign owners, mitigation measures, contingency plans, and monitoring indicators.

### 重点掌握

- `00:03:45` 列出软件项目管理的基本目标，包括满足功能和性能要求、按期交付和控制预算。
- `00:06:37` 说明如何结合估算的代码规模、团队生产率和交付期限判断所需资源。
- `00:12:25` 区分风险的影响对象与风险来源，能以技术或组织风险举例，并说明一个风险可能影响多个方面。
- `00:23:57` 结合发生概率和后果严重程度分析风险，说明风险识别、分析、规划和监控各自的产出。
- `00:41:23` 用预算削减案例解释如何为风险准备应对措施，说明为什么需要持续检查风险清单。

### 回看标注

- `00:15:11` **回看板书或课件** · 找出风险分类表里同时影响两个方面的案例。
- `00:33:50` **回看板书或课件** · 定位讲到的 in general 段落，标出哪些风险总要纳入考虑。
- `00:45:36` **例题或操作** · 说明风险监控如何复查风险清单里的变化。

## 2026-11-30 16:25–17:10 · 人员管理、团队凝聚力与敏捷授权

### 知识点简释

- **人员管理 · People Management** · 公平一致、尊重差异、让成员参与并坦诚沟通，有助于让成员理解目标、反馈障碍和主动承担责任。

  Support the team through consistency, respect, inclusion, and honesty. Recognize contributions and give team members a voice in decisions that affect their work.
- **团队凝聚力与敏捷授权 · Team Cohesion and Empowerment in Agile Teams** · 共同目标、透明约定和知识共享帮助团队协调。授权让成员决定实现方式，同时由待办目标和验收标准约束结果。

  Shared goals, transparent working agreements, and knowledge sharing strengthen cohesion. Empowered teams choose how to implement the work within product goals and acceptance criteria.

### 重点掌握

- `00:07:01` 列出人员管理的四项原则：一致公平（consistency）、尊重（respect）、让成员参与（inclusion）、坦诚（honesty），并用团队管理情境解释各项原则。
- `00:07:59` 把常见激励措施对应到 IT 项目成员的需求层次，例如用团队交流满足社交需求，用认可或奖励回应尊重需求，用培训与发展机会促进自我实现。
- `00:19:59` 复述 Alice 案例的诊断与对策：员工在意项目之后的发展机会，经理通过沟通识别原因，并增加自主权和后续培训。
- `00:20:44` 指出马斯洛模型用于管理的局限。成员在动机和性格上存在差异，管理者需要结合个人情况选择激励措施。
- `00:27:04` 解释高凝聚力团队如何依靠共同目标、成员互助和知识共享维持连续性，并在出问题时集中解决问题。
- `00:33:20` 分析极限编程中授权的利弊。成员参与决策能体现信任，授权范围仍需考虑业务目标和长期任务。
- `00:35:03` 针对同一个软件项目各举一项项目风险、产品风险和商业风险，再说明怎样组织并激励团队来应对交付约束。

### 回看标注

- `00:08:34` **回看板书或课件** · 教材第 639 页。标出 IT 从业者的安全、社交与成长需求，在旁边各补一项可以执行的激励措施。
- `00:14:03` **例题或操作** · 教材第 641 页 Alice 案例。圈出员工的表现、动机和管理者的措施，按三步复述。
- `00:23:36` **待核对** · 老师要求先记下团队工作四问：凝聚力的来源、凝聚力的好处、如何让成员参与和知情、敏捷授权的风险。
- `00:26:00` **回看板书或课件** · 教材第 643 页第二段对应凝聚力的来源。同页后文可一起标出开放沟通与信任。
- `00:31:49` **易错提醒** · 回看教材第 647 页几个 however 转折处，区分短迭代的即时决策与项目的长期业务目标。
- `00:36:03` **例题或操作** · 课堂练习要求自选一个软件系统，把三类风险和团队管理措施写成简短案例。

## 录播缺口与整理状态

- 2026-08-31 15:35–16:20 · 回放暂未提供可用音轨
- 2026-08-31 16:25–17:10 · 回放暂未提供可用音轨
- 2026-10-26 15:35–16:20 · 音轨未识别出可用课堂语音
- 2026-10-26 16:25–17:10 · 音轨未识别出可用课堂语音
- 2026-10-29 08:00–08:45 · 音轨未识别出可用课堂语音
- 2026-10-29 08:50–09:35 · 音轨未识别出可用课堂语音
- 2026-11-02 15:35–16:20 · 音轨未识别出可用课堂语音
- 2026-11-02 16:25–17:10 · 音轨未识别出可用课堂语音
