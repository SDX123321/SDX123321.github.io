# 计算机图形学｜课堂录播笔记

2026–2027 学年第一学期 · 录播清单截至 2026-12-03

已整理 18/24 节 · 已转写 18 节 · 已提取音频 24 节

时间戳从单节录播起点计算。笔记依据语音转写整理，术语、公式和教师强调可按时间点回看。

## 2026-09-02 18:30–19:15 · 计算机图形学导论与图形系统应用

### 知识点简释

- **建模、绘制与交互 · Modeling, Rendering, and Interaction** · 建模描述对象和场景，绘制按视角与材质生成图像，交互把用户操作转换为场景状态的变化。

  Modeling describes objects and scenes. Rendering generates images from a viewpoint using scene materials and lighting. Interaction updates the scene in response to user input.
- **图形学与视觉 · Computer Graphics and Computer Vision** · 场景生成图像是典型的图形学问题，从图像估计对象、姿态或场景结构是典型的计算机视觉问题。

  Computer graphics generates images from scene descriptions. Computer vision estimates objects, poses, or scene structure from images.

### 重点掌握

- `00:10:39` 说明计算机图形学怎样提供生成动画和交互应用所需的对象表示与算法。
- `00:13:08` 比较图形学中的场景表示与绘制、计算机视觉中的输入分析及两者的交集。
- `00:24:43` 区分图形项目中建模、交互与绘制承担的作用。
- `00:32:47` 用汽车等工业设计案例说明图形系统如何服务设计与模拟。
- `00:39:13` 说明键鼠等输入设备如何把人的操作传到虚拟环境。

### 回看标注

- `00:14:36` **回看板书或课件** · 回看 GPU 和 CPU 的课堂说明，区分图形计算与通用控制的职责。
- `00:32:47` **例题或操作** · 按工业设计案例列出几何表示、交互修改和绘制输出分别解决的任务。

## 2026-09-02 19:25–20:10 · 表面细节表达、纹理映射与真实感绘制

### 知识点简释

- **纹理映射 · Texture Mapping** · 用表面的 UV 坐标查找二维纹理，可为同一网格指定颜色、法线或粗糙度。

  Interpolate UV coordinates across each triangle and use them to sample texture data such as color, normals, or roughness.
- **纹理烘焙 · Texture Baking** · 把高精度模型的部分表面细节记录到低精度模型使用的纹理上。法线贴图能改变光照效果，物体轮廓仍取决于几何。

  Bake surface detail from a high-poly mesh into textures for a low-poly mesh. A normal map changes the shading while the underlying geometry determines the silhouette.

### 重点掌握

- `00:07:25` 用高、低精度模型的演示解释纹理烘焙的用途，以及表面细节如何记录在纹理上。
- `00:13:56` 结合头戴设备讨论交互方式、设备负担与使用体验。
- `00:37:10` 说明纹理映射如何把二维图案和颜色对应到三维物体表面。
- `00:43:13` 分析光滑过渡或表面粗糙度等因素如何改变绘制出来的真实感。

### 回看标注

- `00:07:25` **例题或操作** · 回看烘焙操作，区分提供细节的高精度模型、承载结果的低精度模型和目标纹理。
- `00:37:10` **回看板书或课件** · 在课堂图例中区分物体的几何轮廓与纹理提供的表面细节。

## 2026-09-09 18:30–19:15 · 全景拼接、基于样本建模与三维交互

### 知识点简释

- **全景拼接 · Panorama Stitching** · 将有重叠的照片配准并投影到共同画布。固定视点全景支持转头浏览，平移视点所需的视差信息通常缺失。

  Register overlapping photographs, project them onto a common canvas, and blend the seams. Camera translation can cause parallax and ghosting.
- **基于样本的建模 · Example-Based Modeling** · 从已有模型中提取有意义的部件，按几何或语义约束重组，例如用椅背、座面和支腿组合新椅子。

  Retrieve and recombine parts from existing models. Align their attachment points and check geometric and semantic compatibility.

### 重点掌握

- `00:02:44` 区分用多视图拼接构建的可浏览全景与可从新视角渲染的三维模型。
- `00:06:37` 解释照片风格化如何借助样本达到非真实感渲染的视觉效果。
- `00:14:17` 用椅子案例说明如何从已有模型提取部件，并组合、筛选新形状。
- `00:39:44` 对比鼠标键盘、触屏和空间手势交互的输入方式，指出动作识别的环境限制。

### 回看标注

- `00:20:32` **例题或操作** · 回看场景缺失部分的预测案例，区分从已观测区域获取的证据和对缺失内容的推断。
- `00:39:44` **回看板书或课件** · 回看体感控制演示，记录距离和户外环境如何影响动作捕捉。

## 2026-09-09 19:25–20:10 · 场景构建、双目成像与混合现实

### 知识点简释

- **双目视差 · Stereo Disparity** · 在已校正的双目图像中，同一空间点在两张图的横向位移称为视差。在焦距与基线固定时，点越近，视差越大。

  In rectified stereo images, disparity is the horizontal shift of a corresponding point. Depth is Z = fB/d, so nearer points have greater disparity for a fixed focal length and baseline.
- **混合现实 · Mixed Reality (MR)** · 估计设备姿态和现实场景几何，将虚拟对象对齐到现实坐标，并可结合遮挡或交互规则使其与环境协同。

  Estimate the device pose and scene geometry to anchor virtual objects in world coordinates. Scene depth helps determine whether a real surface should occlude a virtual object.

### 重点掌握

- `00:01:31` 举例说明地图和地理信息能够怎样为场景建模提供几何或环境参数。
- `00:19:05` 用两台相机从不同位置观察同一点的例子解释视差为何能用于估计深度。
- `00:36:27` 从光学系统、传感器和计算处理的关系说明计算成像的基本思想。
- `00:42:51` 说明混合现实案例如何把虚拟对象及交互放到现实场景中。

### 回看标注

- `00:19:05` **回看板书或课件** · 回看双目装置示意，用相似三角形梳理相机位置、视差和距离的关系。
- `00:42:51` **例题或操作** · 对照演示，区分场景建模、跟踪和虚拟内容叠加承担的作用。

## 2026-09-16 18:30–19:15 · 图形学的应用与图形系统组成

### 知识点简释

- **图形系统 · Graphics System** · 输入设备产生事件，应用更新对象和场景，图形库及驱动把绘制命令提交到图形硬件，显示设备呈现结果。

  An input event updates the application state. The graphics API and driver submit drawing commands to the GPU, and the display presents the rendered frame.
- **虚拟制作 · Virtual Production** · 通过场景建模、视角控制、布光与合成构建现实中难以布置的镜头。

  Combine virtual scenes and live-action footage. Match camera pose, focal length, movement, lighting, and occlusion for a consistent composite.

### 重点掌握

- `00:06:32` 用影视案例说明图形技术如何构建并渲染拍摄中难以直接布置的场景。
- `00:10:11` 解释显示硬件和图形运算为何同时支持场景构建与真实感渲染。
- `00:38:37` 区分图形系统的硬件载体与软件层，并说明专业图形程序、算法和操作系统如何配合。
- `00:44:18` 以鼠标为例说明输入设备如何把物理位移转换为屏幕中的坐标变化。

### 回看标注

- `00:38:37` **回看板书或课件** · 回看图形系统的软件和硬件划分，列举课堂示例分别属于哪一层。
- `00:42:52` **例题或操作** · 对照机械鼠标与光电鼠标，分别追踪位移感知到坐标变化的过程。

## 2026-09-16 19:25–20:10 · 虚拟现实、CRT 与帧缓冲

### 知识点简释

- **CRT 显示 · Cathode-Ray Tube (CRT) Display** · 电子枪产生电子束，偏转系统控制命中位置，荧光体被电子束激发而发光。

  An electron gun emits a beam that is deflected across the screen. The beam excites phosphors, which emit light and must be refreshed as their brightness decays.
- **帧缓冲 · Framebuffer** · 保存待显示的像素数据。双缓冲通常在后台缓冲中绘制一帧，完成后再交换显示缓冲。

  A framebuffer stores pixel data. Double buffering draws the next frame in a back buffer and presents it when complete. Synchronizing presentation with display refresh can reduce tearing.

### 重点掌握

- `00:02:01` 用典型交互场景区分 VR、AR 与 MR，并指出虚拟对象与物理环境之间的关系。
- `00:10:33` 按电子发射、聚焦加速、偏转和激发荧光层的顺序解释 CRT 显示。
- `00:15:03` 说明余晖与显示刷新如何共同影响画面持续性和可见闪烁。
- `00:28:26` 区分帧缓冲、显示控制器和显示处理器的职责。
- `00:32:52` 根据需要区分的颜色数计算索引位数，例如 16 色需 4 位、256 色需 8 位。

### 回看标注

- `00:23:56` **例题或操作** · 回看 CRT 演示视频，把看到的扫描现象和电子束工作过程对应起来。
- `00:41:38` **回看板书或课件** · 对照不同照明下的同一颜色示例，观察光照如何改变颜色感知。

## 2026-09-23 18:30–19:15 · 视觉认知与显示技术

### 知识点简释

- **撒切尔效应 · Thatcher Effect** · 照片倒置时较难察觉单独倒置的眼睛和嘴巴。转回正向后，五官的相对关系异常变得明显。

  Inverted eyes and mouth are harder to notice when the whole face is upside down. The abnormal arrangement is obvious when the face is turned upright.
- **立体显示 · Stereoscopic Display** · 向左右眼提供对应不同视点的图像，使视觉系统能利用双目视差判断相对深度。

  Present a different view to each eye so that binocular disparity provides a cue to relative depth. Crosstalk or excessive disparity can make fusion difficult.

### 重点掌握

- `00:02:08` 将凹脸错觉与五官局部翻转造成的撒切尔效应区分开，分别说明视觉经验与人脸方向的影响。
- `00:05:34` 解释把整张人脸倒过来时，单独翻转眼睛和嘴巴造成的异常为何更难察觉。
- `00:06:33` 双目视觉：人眼通过左右眼视差感知立体物体（如比萨斜塔的远近错觉）
- `00:08:04` 视错觉现象：棋盘格中上下矩形块大小对比、空间点突出性判断等（视觉认知特性）
- `00:10:22` 视网膜结构：视锥细胞（高分辨率）与视杆细胞（低分辨率）的分工，影响图像感知
- `00:11:17` 从刺激变化和观察条件比较静态错觉与表观运动，避免用单一的生理刷新频率解释所有现象。

### 回看标注

- `00:02:38` **回看板书或课件** · 切尔赫夫1973年研究：人脸可由5个特征维度有效划分（需回看教材图）
- `00:04:04` **回看板书或课件** · 人脸特征与文化/种族关联：洛杉矶区域人脸划分示例（需回看教材图）
- `00:12:41` **回看板书或课件** · 双目视错觉应用：地板悬崖、斑马线、商品包装等场景（需回看教材图）
- `00:18:09` **回看板书或课件** · 色觉差异：女性四色觉（RGB+光谱）比男性（三色觉）更丰富，影响视觉体验

## 2026-09-23 19:25–20:10 · 图形学基础：显示设备与图形-图像转换

### 知识点简释

- **几何表示与像素表示 · Geometric and Raster Representations** · 几何图形保存点、线、面等构造。位图保存采样后的像素。放大几何图形可重新绘制，放大位图需要对已有像素插值。

  A geometric representation stores primitives such as points, lines, and surfaces. A raster image stores sampled pixels. Geometry can be rasterized at a new resolution, while resizing a raster image requires resampling.
- **投影与光栅化 · Projection and Rasterization** · 投影把空间位置映射到成像平面。光栅化根据投影后的图元确定哪些像素或采样点被覆盖。

  Projection maps scene geometry onto the image plane. Rasterization determines which screen samples are covered by each projected primitive.

### 重点掌握

- `00:14:27` 图形学中图形（graph）与图像（image）的核心区别：图形具有结构稳定性（放大缩小结构不变），图像由像素组成（放大后可见像素结构）。图形的基本要素是几何结构，图像的基本元素是像素。图形通过投影转换为图像，这一过程是图形学的核心任务。
- `00:15:28` 图形学的硬件基础：显示设备（如CRT、LCD、LED）的演变历史，从1930s的100线分辨率到现代4K/3D/可卷曲电视，强调显示设备对家庭布局和交互方式的影响。
- `00:16:51` 图形处理流程：图形（模型）→ 变换（几何变换）→ 光栅化 → 图像（显示器）。其中变换是核心环节，包括模型坐标系、世界坐标系、视点坐标系等坐标系转换。
- `00:19:19` 齐次坐标系：通过添加齐次坐标（x, y, z, w）实现三维变换的矩阵运算，w=1时退化为普通坐标。齐次坐标是实现平移、旋转、缩放等变换的关键，例如平移变换的矩阵表示为：[1 0 0 dx; 0 1 0 dy; 0 0 1 dz; 0 0 0 1]。

### 回看标注

- `00:24:46` **回看板书或课件** · 回看齐次坐标系的矩阵运算：4×4矩阵的行乘列运算，理解平移变换中w=1的含义。重点：齐次坐标系中w=1时，x'=x+dx, y'=y+dy, z'=z+dz。该部分是考试重点，需手算验证。
- `00:32:15` **回看板书或课件** · 视点变化（相机坐标系）：世界坐标系到相机坐标系的转换（W→E），是图形投影的核心环节。理解相机如何将三维场景投影为二维图像，涉及透视投影和正投影的区别。
- `00:35:15` **回看板书或课件** · 透视投影与正投影：透视投影（单点/两点/三点透视）用于真实场景，正投影（等比例投影）用于结构图（如工程制图）。需掌握透视投影中消失点的计算（如一点透视、两点透视、三点透视）。

## 2026-10-14 18:30–19:15 · Python图形学基础与OpenCV应用

### 知识点简释

- **OpenCV 图像表示 · Image Representation in OpenCV** · Python 接口把常见图像表示为多维数组，灰度图一般按行、列索引，默认读取的彩色图通常额外包含 BGR 通道。

  A grayscale image commonly has shape (height, width). A color image read with the default settings has three channels in BGR order.
- **图像坐标与数组索引 · Image Coordinates and Array Indexing** · 绘图接口中的点常记作 (x, y)，访问像素数组常写作 image[y, x]，因为数组先行后列。

  A drawing API commonly takes a point as (x, y), while a row-major image array is indexed as image[y, x]. Check bounds and the direction of the y-axis.

### 重点掌握

- `00:03:23` Python是面向对象的脚本语言，有简单易学、免费开源、可移植性强等优点，主要应用领域包括数据科学、机器学习、外部开发等技术领域，广泛作为编程教学语言使用。
- `00:04:58` print函数用于屏幕输出，数字直接传入，文本需用单引号或双引号包裹（必须是英文引号），例如print(1234)或print('今天天气真不错')。
- `00:07:28` Python代码通过缩进（4个空格或1个tab）区分代码块，print函数默认在输出后添加换行符，三行print代码可输出三行信息。
- `00:10:26` PyOpenGL是Python的第三方扩展库，用于实现OpenGL的基础功能，可与Python结合进行图形开发，支持数据可视化、游戏开发等场景。
- `00:14:02` NumPy提供数组对象，支持一维、二维及高维数组，可进行高效数学运算，数组默认数据类型为64位浮点数，可通过dtype指定其他类型。

### 回看标注

- `00:14:30` **回看板书或课件** · 回看NumPy的shape函数获取数组维度，zeros创建全零数组，ones创建全一数组，arange生成等差数列，random.rand生成随机数组。注意：数组索引从0开始，切片语法如[0:2]表示0到1（不包括2）。
- `00:15:29` **回看板书或课件** · 回看NumPy的广播机制：不同尺寸数组运算时，NumPy会自动扩展至相同尺寸，再逐元素相加。注意：矩阵乘法使用@符号，点积使用dot函数。
- `00:19:15` **回看板书或课件** · 回看Pillow库读取图片并转换为NumPy数组，通过索引访问像素点颜色，使用切片和广播操作实现图片混合与降采样。

## 2026-10-14 19:25–20:10 · 图形学基础概念与直线段生成算法

### 知识点简释

- **DDA 画线 · Digital Differential Analyzer (DDA) Line Drawing** · 把线段沿变化较大的坐标轴分步推进，另一坐标按固定增量更新，再将连续位置舍入到像素。

  Set the number of steps to the larger of |Δx| and |Δy|. Divide both coordinate differences by that count, advance by the resulting increments, and round each sample to a pixel. Plot one pixel when the endpoints coincide.
- **坐标变换链 · Coordinate Transformation Pipeline** · 世界坐标经过视图变换、投影和视口映射，最终得到屏幕上的位置。画线算法处理的是屏幕采样。

  Transform a point from model space to world, view, and clip space. Perspective division produces normalized device coordinates, and the viewport transform maps them to screen coordinates.

### 重点掌握

- `00:05:29` 图形与图像的区别：图形以线、面（直线、曲线、平面、曲面）等要素为基准，需通过投影形成关联；图像以像素为基准，直接研究像素要素。
- `00:07:37` 坐标系转换关系：世界坐标系 → 相机坐标系 → 眼睛坐标系（屏幕坐标系），图形学操作基于二维（XY）或三维（XYZ）向量数据。
- `00:11:01` 直线段的核心：两点确定一条直线，线段上任意点满足斜率一致的公式（(y2-y1)/(x2-x1)）。
- `00:12:27` 直线段生成原理：通过离散化点序列实现，需解决绘图仪路径问题（横纵步进判断），最终通过偏差计算确定下一步方向。

### 回看标注

- `00:24:02` **回看板书或课件** · 主点比较法的偏差计算公式：F = x_a * y - y_a * x，用于判断当前点相对于目标线的偏差方向（>0或<0）。
- `00:26:21` **回看板书或课件** · 主点比较法的迭代规则：若F >= 0，则x方向步进；若F < 0，则y方向步进（每次步进1单位）。
- `00:32:35` **回看板书或课件** · 直线段生成的判据逻辑：根据当前偏差F的符号决定下一步方向（x或y方向），直至偏差在可接受范围内。

## 2026-10-21 18:30–19:15 · 曲线生成核心技术

### 知识点简释

- **插值与拟合 · Interpolation and Curve Fitting** · 插值要求曲线经过给定数据点。拟合允许残差，用较简洁的曲线表达含噪点的总体趋势。

  Interpolation requires the curve to pass through every given point. Fitting allows residual errors to capture the overall trend of noisy measurements.
- **曲线离散化与 B 样条 · Curve Tessellation and B-Splines** · 把曲线采样成折线即可交给线段算法绘制。B 样条基函数具有局部支撑，移动控制点通常只影响附近的曲段。

  Draw a curve by sampling it into a polyline. B-spline basis functions have local support, so moving one control point affects only part of the curve.

### 重点掌握

- `00:01:40` 曲线生成的四种核心技术：规则曲线（如圆弧，可用方程表达）、拟合（通过数据点估计曲线形态）、插值（由离散点构筑曲线）、B样条（拟合与插值的近似思路）
- `00:04:11` 曲线处理的核心思路：将复杂曲线切分为直线段逼近，通过直线段绘制实现曲线生成
- `00:05:41` 圆弧绘制的典型算法：基于点比较法（Bresenham算法），通过迭代判断点是否在弧内侧，逐步逼近弧线
- `00:10:19` 点比较法的核心机制：通过判断当前点与弧线的距离，决定下一步沿X或Y方向移动，保持点与弧线的相对距离

### 回看标注

- `00:15:07` **回看板书或课件** · 理解点比较法的迭代过程：从初始点出发，根据F(x,y)的符号判断下一步方向（X负方向或Y正方向）直到接近终点B点。F(x,y) = (x^2 + y^2 - r^2) 为判断函数，当F(x,y) < 0时向X负方向移动，F(x,y) > 0时向Y正方向移动，F(x,y) = 0时归为X负方向移动。注意：该算法适用于第一
- `00:19:00` **回看板书或课件** · DDA算法推导：基于圆的方程x^2 + y^2 = r^2，通过微分得到迭代关系式，形成矩阵形式（2x2矩阵）用于计算下一位置点。需注意DDA算法在实际应用中会因数值误差导致圆弧逐渐扩大，需通过调整矩阵实现精确绘制

## 2026-10-21 19:25–20:10 · 贝塞尔曲线与区域填充

### 知识点简释

- **贝塞尔曲线 · Bézier Curve** · 二次曲线用 (1−t)²、2t(1−t)、t² 加权三个控制点。三次曲线使用三次 Bernstein 基，首尾分别通过第一个和最后一个控制点。

  Bernstein basis functions blend the control points. The curve passes through its first and last control points, and the adjacent control polygon edges determine its endpoint tangent directions.
- **区域填充 · Region Filling** · 种子填充从已知内部像素向邻域扩张。扫描线填充求水平线与边界的交点，再按规则填充内部区间。

  Seed filling expands from an interior pixel through connected neighbors. Scanline filling finds intersections with the boundary and fills the interior intervals.

### 重点掌握

- `00:08:24` 一次贝塞尔曲线为 (1−t)P₀+tP₁，0≤t≤1。
- `00:09:18` 二次贝塞尔曲线为 (1−t)²P₀+2t(1−t)P₁+t²P₂。
- `00:09:46` 三次贝塞尔曲线为 (1−t)³P₀+3t(1−t)²P₁+3t²(1−t)P₂+t³P₃。

### 回看标注

- `00:08:24` **回看板书或课件** · 回看一次贝塞尔曲线的推导，核对每个控制点的系数，并代入 t=0、t=1 检查端点。
- `00:10:15` **回看板书或课件** · 回看矩阵表示，把三次 Bernstein 基展开为多项式，并核对幂次与控制点的次序。

## 2026-11-11 18:30–19:15 · 扫描线填充与二维齐次变换

### 知识点简释

- **有效边表 AET · Active Edge Table (AET)** · 只维护与当前扫描线相交的非水平边，记录当前交点 x、离开扫描的 y 上界及每行增量 Δx/Δy。

  Track the nonhorizontal edges that intersect the current scanline. Store each edge’s current x intersection, upper y limit, and per-row increment Δx/Δy.
- **扫描线奇偶规则 · Scanline Even–Odd Rule** · 对交点按 x 排序后交替判定内外。通常包含下端点并排除上端点，以免共享顶点被重复计数。

  Sort the boundary intersections by x and alternate between outside and inside. Use a half-open y interval to handle shared vertices consistently.

### 重点掌握

- `00:01:27` 有效边表（AET）存储多边形边信息，包含X坐标、Ymax（边端点最大Y值）、斜率和Next指针，用于推扫式检测多边形。
- `00:04:17` AET通过逐行扫描Y坐标（1到12），每行记录与当前Y值相交的边，Ymax表示边端点最大Y值，斜率由两点计算。
- `00:12:05` 区域填充算法：以边为边界，左侧像素保持原状态，右侧像素取反（0变1），重复遍历边生成填充区域。
- `00:22:18` 按 4 连通和 8 连通分别判断像素是否相连，并说明对角像素在两种邻域定义中的差别。
- `00:33:08` 二维变换矩阵（3×3）包含平移、比例、旋转、反射、错切操作，需用矩阵乘法实现，向量需以齐次坐标（X,Y,1）表示。

### 回看标注

- `00:01:27` **回看板书或课件** · 画出AET结构示意图，标注X、Ymax、斜率、Next字段。注意Ymax是边端点最大Y值。
- `00:04:17` **例题或操作** · 用具体多边形（如Y=1时边P2-P3、P3-P4、P4-P5、P5-P6）演示AET推扫过程。
- `00:12:05` **例题或操作** · 手动模拟区域填充：从一条边开始，左侧不变、右侧取反，重复遍历生成填充区域。

## 2026-11-11 19:25–20:10 · 二维变换与坐标系

### 知识点简释

- **二维齐次坐标 · 2D Homogeneous Coordinates** · 用 (x, y, 1) 表示点后，平移、旋转、缩放都可以写成 3×3 矩阵。列向量约定下，平移量在末列。

  Represent a point as (x, y, 1) to express translation, rotation, and scaling with 3×3 matrices. Use a final coordinate of zero for a direction vector.
- **复合变换 · Composite Transformations** · 列向量左乘时，先 A 后 B 写成 BA。绕任意点旋转可先把中心移到原点，再旋转，最后移回。

  With column vectors, applying A and then B gives BA. To rotate about a pivot, translate it to the origin, rotate, and translate back.

### 重点掌握

- `00:02:09` 二维平移变换公式：X' = X + TX, Y' = Y + TY
- `00:02:43` 齐次坐标系下平移矩阵为 [1, 0, TX; 0, 1, TY; 0, 0, 1]
- `00:04:13` 矩阵乘法规则：前矩阵取行，后矩阵取列，结果为1×3向量
- `00:07:32` 复合变换的矩阵表示：点在前，矩阵在后（P × T）
- `00:09:25` 变换顺序的重要性：T1 × T2 ≠ T2 × T1，顺序不能颠倒

### 回看标注

- `00:02:43` **回看板书或课件** · 齐次坐标系中平移矩阵的正确摆放位置（点在前，矩阵在后）：[1, 0, TX; 0, 1, TY; 0, 0, 1]，注意不要与教材中可能的左右摆放混淆。回看板书或课件，确认平移矩阵的结构。若教材中矩阵摆放不同，需理解其物理意义。注意：平移矩阵的TX、TY必须在第三列。若不理解，可参考教材第X页（需核对）或使用AI辅助拆
- `00:09:25` **回看板书或课件** · 复合变换的顺序问题：实际应用中，变换顺序不能颠倒（如T1 × T2 ≠ T2 × T1）。回看课件中关于旋转平移的案例（如以点Q为中心的旋转），理解为什么需要先平移至原点再旋转再平移回原位置。注意：旋转操作必须在平移后的坐标系中进行。若不理解，可参考教材第X页（需核对）或使用AI辅助拆解。

## 2026-11-18 18:30–19:15 · 三维空间变换与图形建模

### 知识点简释

- **平行与透视投影 · Parallel and Perspective Projection** · 平行投影的投影线方向固定。透视投影的投影线通过同一视点，并通过齐次除法体现近大远小。

  Parallel projectors share a fixed direction. Perspective projectors pass through a common center of projection, so distant objects appear smaller.
- **三维齐次矩阵 · 3D Homogeneous Transformation Matrices** · 用 4×4 矩阵统一表达三维坐标变换。计算透视投影时，变换到裁剪坐标后再用 w 对坐标归一化。

  Use 4×4 matrices to represent and combine 3D transformations. After projection and clipping, divide the clip-space coordinates by w to obtain normalized device coordinates.

### 重点掌握

- `00:02:35` 三维场景投影分为正投影、斜投影和透视投影，其中透视投影根据汇聚点数量分为一点、两点、三点透视，核心是将三维场景转换为二维显示器坐标
- `00:03:38` 说明 4×4 齐次矩阵如何进行投影，透视投影后如何用 w 归一化并得到屏幕位置。
- `00:10:25` 图形对象显示表达（如直线Y=f(x)、圆x²+y²=r²）是基础，复杂图形最终通过直线段实现显示
- `00:14:40` 参数表达通过降维处理（如曲线用一维参数T表示二维点）简化计算，支持曲率、饶率等几何特性分析

### 回看标注

- `00:02:35` **回看板书或课件** · 回看透视投影的三点汇聚点示意图（一点、两点、三点透视的视觉效果）
- `00:14:40` **回看板书或课件** · 回看参数表达的降维原理及曲率/饶率计算示例

## 2026-11-18 19:25–20:10 · 细分网格与三维重建

### 知识点简释

- **Catmull–Clark 细分 · Catmull–Clark Subdivision** · 由旧网格算出面点、边点与新顶点，再重连成四边形。重复细分可以用更密的网格逼近平滑曲面。

  Compute face points, edge points, and updated vertex points, then connect them into quadrilaterals. Repeated subdivision approximates a smooth surface.
- **多视图三维重建 · Multi-View 3D Reconstruction** · 不同视角提供互补观测。建立可靠对应后，可利用相机模型估计几何并将多次观测融合。

  Estimate camera poses, match features across views, and recover geometry by triangulating correspondences or estimating depth. Fuse the observations into a point cloud or mesh.

### 重点掌握

- `00:02:32` 细分网格的点类型划分：面点（每个面提取一个点）、边点（边生成的点）、顶点（新生成的点）
- `00:04:29` 细分网格的生成机制：先生成面点，再由面点和面边界生成边点，最后由边点和面点生成新顶点，形成细化网格
- `00:06:23` 基于四边形的细分策略：每个面（四边形）直接生成新点，无需考虑点类型，计算简单
- `00:08:21` 三角形网格细分：每个三角形找三条边生成新点，重新连接成网格

### 回看标注

- `00:05:53` **易错提醒** · 细分网格的失真问题：迭代次数增加会导致形状失真，累积误差可能使模型变为球形（需结合应用需求控制迭代次数）
- `00:12:55` **回看板书或课件** · 三维重建的两种模式：被动式（自然光，如手机拍照）和主动式（设备发射能量，如雷达）
- `00:14:22` **易错提醒** · 被动式与主动式优缺点对比：被动式成本低、破坏性小，但对玻璃等有折射问题；主动式精度高但代价高且可能有破坏性
- `00:20:19` **回看板书或课件** · RGB-D设备原理：通过红外发射器与RGB相机协同获取深度信息，实现三维重建

## 2026-11-25 18:30–19:15 · 视频与深度图基础

### 知识点简释

- **视频的时间冗余 · Temporal Redundancy in Video** · 相邻画面常有相似区域。预测编码可用运动补偿从参考帧推测当前帧，并编码预测残差。

  Inter-frame coding uses motion compensation to predict the current frame from a reference frame and encodes the residual prediction error.
- **深度图 · Depth Map** · 深度图记录像素方向上对应点的距离信息。已知相机内参及深度定义后，可反投影为三维点。

  A depth map stores one depth measurement per pixel. Back-project valid samples into 3D using camera intrinsics and the sensor’s depth convention.

### 重点掌握

- `00:03:41` 比较帧率对运动连贯性的影响，结合对象速度、曝光与显示条件解释感知差异。
- `00:04:37` 视频冗余性：标准帧率（20-30fps）下，场景变化缓慢导致大量冗余数据
- `00:06:34` 关键帧定义：视频中变化显著的帧，后续普通帧与前一关键帧高度相似
- `00:08:33` 关键帧选取指标：图像相似性、参数稳定性、显著性变化等

### 回看标注

- `00:03:41` **回看板书或课件** · 用不同帧率的视频对比播放观感与相邻帧差异，记录对象速度和拍摄条件。
- `00:08:33` **例题或操作** · 关键帧选取策略：从图像相似性、参数稳定性、显著性变化等角度分析关键帧选取的指标和流程

## 2026-11-25 19:25–20:10 · 三维建模回顾、三表结构与真实感绘制

### 知识点简释

- **网格点、边、面表 · Mesh Vertex, Edge, and Face Tables** · 点表保存坐标，边和面通过索引记录连接关系。相邻面可以共享顶点，拓扑与坐标可分别处理。

  The vertex table stores coordinates. Edge and face tables store connectivity through indices. Adjacent faces can share vertices, and vertex winding determines face orientation.
- **ICP 配准 · Iterative Closest Point (ICP) Registration** · 迭代最近点反复建立近邻对应并估计刚体变换，使两个点云在同一坐标系中对齐，便于后续融合。

  Repeatedly match nearest points and estimate a rigid transform to align two point clouds. Poor initialization or small overlap can lead to an incorrect alignment.
- **真实感绘制 · Realistic Rendering** · 照明和材质决定表面如何反射光，纹理使这些参数随位置变化。几何、相机和可见性共同决定最终像素。

  Visibility determines which surfaces contribute to each pixel. Shading uses lights and material properties, and texture maps vary those properties across the surface.

### 重点掌握

- `00:01:32` 解释深度数据的处理顺序：用迭代最近点（ICP）做姿态配准，再融合对齐的观测以形成三维结果。
- `00:07:19` 用谢尔宾斯基三角形演示递归建模，说明反复分割与移除如何产生自相似结构。
- `00:30:25` 区分顶点表、边表和面表，说明这三类数据与多面体欧拉关系所涉及的顶点、边和面有什么联系。
- `00:31:43` 解释消隐用于处理物体间遮挡，并辨认物体空间法、图像空间法和物像空间法三个名称。
- `00:34:06` 区分建模、绘制和交互三项任务，说明绘制如何让给定模型呈现预期的视觉效果。

### 回看标注

- `00:03:02` **回看板书或课件** · 分形、粒子系统和其他建模方法在本节作为拓展介绍。标出各自代表性应用即可。
- `00:31:14` **教师明确强调** · 老师将三表结构和消隐列为基本概念。消隐算法的具体步骤在本节略讲。
- `00:33:37` **教师明确强调** · 后续章节的光照和纹理是老师点出的重点，光线追踪作为拓展。相邻提到的模型术语请对照课件核词。

## 录播缺口与整理状态

- 2026-10-28 18:30–19:15 · 音轨未识别出可用课堂语音
- 2026-10-28 19:25–20:10 · 音轨未识别出可用课堂语音
- 2026-11-04 18:30–19:15 · 音轨未识别出可用课堂语音
- 2026-11-04 19:25–20:10 · 音轨未识别出可用课堂语音
- 2026-12-02 18:30–19:15 · 音轨未识别出可用课堂语音
- 2026-12-02 19:25–20:10 · 音轨未识别出可用课堂语音
