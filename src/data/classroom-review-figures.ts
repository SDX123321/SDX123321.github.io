type Diagram = {
  caption: string
  items: readonly (readonly [label: string, description: string])[]
  links?: readonly string[]
  takeaway?: string
}

export const reviewFigures: Readonly<Record<string, Diagram>> = {
  'graphics-pipeline': {
    caption: '由三维场景生成画面',
    items: [
      ['场景与相机', '点、线、面与观察位置'],
      ['变换与投影', '将几何映射到屏幕'],
      ['光栅化与着色', '确定覆盖，计算像素颜色'],
      ['帧缓冲', '存放像素，供显示刷新'],
    ],
    links: ['→', '→', '→'],
  },
  'graphics-transform': {
    caption: '同一点交换变换顺序后的结果',
    items: [
      ['先平移，再旋转', '(1,0) → (2,0) → (0,2)'],
      ['先旋转，再平移', '(1,0) → (0,1) → (1,1)'],
    ],
    takeaway: '两组使用同样的操作，向右平移 1，绕原点逆时针旋转 90°。',
  },
  'database-enrollment': {
    caption: '学生与课程的多对多关系如何落成表',
    items: [
      ['学生表', '主码：学号'],
      ['选课表', '外码：学号、课程号；记录成绩'],
      ['课程表', '主码：课程号'],
    ],
    links: ['1 ↔ 多', '多 ↔ 1'],
    takeaway: '每条选课记录对应一个学生和一门课程。学生和课程各自都能对应多条选课记录。',
  },
  'database-sql': {
    caption: '分组查询的逻辑处理顺序',
    items: [
      ['WHERE', '只保留有效选课记录'],
      ['GROUP BY', '按课程号合并成组'],
      ['HAVING', '只保留选课人数超过 30 的组'],
      ['SELECT', '输出课程号和人数'],
    ],
    links: ['→', '→', '→'],
    takeaway: 'WHERE 筛行，HAVING 筛组。图从选定 FROM 数据源后开始。',
  },
  'image-digitization': {
    caption: '采样和量化分别离散化什么',
    items: [
      ['连续图像', '位置和亮度都可连续变化'],
      ['采样位置', '例如取 800×600 个位置'],
      ['量化灰度', '8 位可表示 256 个灰度级'],
    ],
    links: ['→', '→'],
    takeaway: '缩小像素网格会减少空间细节，降低位深会减少可区分的亮度档位。',
  },
  'image-frequency': {
    caption: '频域滤波的四步',
    items: [
      ['输入图像 f', '像素在空间域排成网格'],
      ['DFT 得到 F', '用频率分量表示图像'],
      ['构造 G = H·F', '按频点相乘，保留或抑制分量'],
      ['逆 DFT 得到 g', '恢复到空间域像素'],
    ],
    links: ['→', '→', '→'],
    takeaway: '若预先将低频移到频谱中心，滤波器要使用相同约定，逆变换前需撤销移频。',
  },
  'ml-data': {
    caption: '训练、验证与测试各自回答的问题',
    items: [
      ['训练集', '用样本调整模型参数'],
      ['验证集', '选择模型、超参数和停止时机'],
      ['测试集', '对最终方案做独立评估'],
    ],
    links: ['→', '→'],
    takeaway: '均值和标准差等预处理参数也应由训练集估计。',
  },
  'ml-gradient': {
    caption: '同一梯度怎样产生不同的更新结果',
    items: [
      ['η = 0.1', 'w：1 → 1.4 → 1.72，逐步靠近 3'],
      ['η = 1', 'w：1 → 5 → 1，反复越过 3'],
    ],
    takeaway: '在 L(w)=(w−3)² 的例子中，从 w=1 出发，两组都按 w ← w−η·2(w−3) 更新。',
  },
  'software-verification': {
    caption: '同一个订单案例怎样区分验证与确认',
    items: [
      ['验证 · Verification', '按规格检查库存不足时系统是否返回约定的错误提示。'],
      ['确认 · Validation', '请实际用户试做下单任务，观察提示能否帮助他们完成工作。'],
    ],
  },
  'software-risk': {
    caption: '从发现风险到跟踪应对',
    items: [
      ['识别', '核心接口只有一人熟悉'],
      ['评估', '评估离岗概率和交付影响'],
      ['应对', '安排交叉评审和交接演练'],
      ['监控', '跟踪文档和替补人员覆盖'],
    ],
    links: ['→', '→', '→'],
  },
}
