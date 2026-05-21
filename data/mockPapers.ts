import type { Paper } from "@/types/paper";

export const mockPapers: Paper[] = [
  {
    id: "1",
    title: "Spatial-Frequency Collaborative Representation for Deepfake Detection",
    authors: "Wei Chen, Liang Zhang, Ming Xu",
    year: 2024,
    arxivLink: "https://arxiv.org/abs/2401.00001",
    label: "strong",
    abstract:
      "We propose a dual-branch network that jointly models spatial texture inconsistencies and frequency-domain artifacts for robust deepfake detection across unseen manipulation methods.",
    relevanceReason:
      "直接针对空间域与频域特征协同建模，与用户检索的空间-频域融合方向高度一致。",
    reviewCategory: "空间-频域融合检测方法",
    supportedClaim:
      "空间域与频域特征的协同融合能够显著提升深度伪造检测的跨数据集泛化能力。",
    citation:
      "Chen, W., Zhang, L., & Xu, M. (2024). Spatial-Frequency Collaborative Representation for Deepfake Detection. arXiv preprint arXiv:2401.00001.",
  },
  {
    id: "2",
    title: "FreqNet: Frequency-Aware Deep Learning for Face Forgery Detection",
    authors: "Sarah Johnson, David Park, Emily Liu",
    year: 2023,
    arxivLink: "https://arxiv.org/abs/2305.00002",
    label: "strong",
    abstract:
      "FreqNet introduces a learnable frequency filter bank that captures high-frequency compression artifacts introduced during face synthesis pipelines.",
    relevanceReason:
      "核心方法基于频域特征提取，适用于分析伪造痕迹在频率谱中的分布规律。",
    reviewCategory: "频域深度伪造检测",
    supportedClaim:
      "频域分析能够有效揭示 GAN 与扩散模型生成人脸中的高频伪影模式。",
    citation:
      "Johnson, S., Park, D., & Liu, E. (2023). FreqNet: Frequency-Aware Deep Learning for Face Forgery Detection. arXiv preprint arXiv:2305.00002.",
  },
  {
    id: "3",
    title: "Cross-Dataset Generalization in Deepfake Detection via Domain-Invariant Features",
    authors: "Hao Wang, Yuki Tanaka, Priya Sharma",
    year: 2024,
    arxivLink: "https://arxiv.org/abs/2403.00003",
    label: "strong",
    abstract:
      "This work presents a domain-invariant feature learning framework that improves cross-dataset generalization for deepfake detectors trained on limited source domains.",
    relevanceReason:
      "聚焦跨数据集泛化问题，与用户在关键词中关注的 generalization 直接对应。",
    reviewCategory: "跨数据集泛化",
    supportedClaim:
      "域不变特征学习是提升深度伪造检测器未知数据集性能的关键策略。",
    citation:
      "Wang, H., Tanaka, Y., & Sharma, P. (2024). Cross-Dataset Generalization in Deepfake Detection via Domain-Invariant Features. arXiv preprint arXiv:2403.00003.",
  },
  {
    id: "4",
    title: "ArtifactMiner: Fine-Grained Forgery Artifact Detection in Manipulated Faces",
    authors: "James Miller, Anna Kowalski, Robert Chen",
    year: 2022,
    arxivLink: "https://arxiv.org/abs/2211.00004",
    label: "strong",
    abstract:
      "ArtifactMiner localizes subtle forgery artifacts at pixel and patch levels, enabling interpretable detection of face manipulation traces.",
    relevanceReason:
      "从伪造伪影检测角度切入，适合支撑关于局部不一致性检测的论述。",
    reviewCategory: "伪造伪影检测",
    supportedClaim:
      "细粒度伪影定位有助于提升检测器对新型伪造手段的可解释性与鲁棒性。",
    citation:
      "Miller, J., Kowalski, A., & Chen, R. (2022). ArtifactMiner: Fine-Grained Forgery Artifact Detection in Manipulated Faces. arXiv preprint arXiv:2211.00004.",
  },
  {
    id: "5",
    title: "TransFake: Transformer-Based Multi-Scale Deepfake Detection",
    authors: "Michael Brown, Lisa Wang, Kevin Lee",
    year: 2023,
    arxivLink: "https://arxiv.org/abs/2308.00005",
    label: "strong",
    abstract:
      "TransFake leverages a hierarchical Vision Transformer to capture long-range dependencies and multi-scale forgery cues in manipulated facial images.",
    relevanceReason:
      "代表 Transformer 架构在深度伪造检测中的主流应用，适合作为方法综述的参考。",
    reviewCategory: "Transformer 深度伪造检测",
    supportedClaim:
      "Transformer 的多尺度自注意力机制能够捕获长程伪造线索，提升检测精度。",
    citation:
      "Brown, M., Wang, L., & Lee, K. (2023). TransFake: Transformer-Based Multi-Scale Deepfake Detection. arXiv preprint arXiv:2308.00005.",
  },
  {
    id: "6",
    title: "DualStream: Joint Spatial and Frequency Learning for Face Forgery Detection",
    authors: "Xiaoming Li, Fei Zhao, Nina Patel",
    year: 2025,
    arxivLink: "https://arxiv.org/abs/2501.00006",
    label: "strong",
    abstract:
      "DualStream fuses spatial CNN features with DCT-based frequency representations through cross-attention, achieving state-of-the-art cross-manipulation generalization.",
    relevanceReason:
      "双流架构显式融合空间与频域信息，是空间-频域融合方向的核心代表工作。",
    reviewCategory: "空间-频域融合检测方法",
    supportedClaim:
      "跨注意力机制下的双流融合可以同时利用纹理不一致性与频谱异常特征。",
    citation:
      "Li, X., Zhao, F., & Patel, N. (2025). DualStream: Joint Spatial and Frequency Learning for Face Forgery Detection. arXiv preprint arXiv:2501.00006.",
  },
  {
    id: "7",
    title: "Generalizing Deepfake Detectors to Unseen GAN Architectures",
    authors: "Tom Anderson, Maria Garcia, Chen Wei",
    year: 2021,
    arxivLink: "https://arxiv.org/abs/2106.00007",
    label: "strong",
    abstract:
      "We study generalization gaps when deepfake detectors encounter unseen GAN architectures and propose meta-learning strategies to mitigate performance degradation.",
    relevanceReason:
      "专门讨论检测器对未知 GAN 架构的泛化能力，补充跨数据集泛化研究视角。",
    reviewCategory: "跨数据集泛化",
    supportedClaim:
      "元学习策略可有效缓解深度伪造检测器面对未知生成架构时的性能下降。",
    citation:
      "Anderson, T., Garcia, M., & Wei, C. (2021). Generalizing Deepfake Detectors to Unseen GAN Architectures. arXiv preprint arXiv:2106.00007.",
  },
  {
    id: "8",
    title: "High-Frequency Residual Analysis for Deepfake Forensics",
    authors: "Rachel Green, Oliver Smith, Ying Huang",
    year: 2022,
    arxivLink: "https://arxiv.org/abs/2204.00008",
    label: "strong",
    abstract:
      "This paper analyzes high-frequency residual patterns in deepfake images and proposes a lightweight detector based on band-pass filtering and residual learning.",
    relevanceReason:
      "高频残差分析是频域检测的经典思路，与用户关注的频域特征方向契合。",
    reviewCategory: "频域深度伪造检测",
    supportedClaim:
      "带通滤波结合残差学习能够高效捕获深度伪造图像中的高频异常模式。",
    citation:
      "Green, R., Smith, O., & Huang, Y. (2022). High-Frequency Residual Analysis for Deepfake Forensics. arXiv preprint arXiv:2204.00008.",
  },
  {
    id: "9",
    title: "ViT-DFD: Vision Transformer Framework for Robust Face Forgery Detection",
    authors: "Daniel Kim, Sophie Martin, Akira Sato",
    year: 2024,
    arxivLink: "https://arxiv.org/abs/2406.00009",
    label: "strong",
    abstract:
      "ViT-DFD adapts pre-trained Vision Transformers for face forgery detection with minimal fine-tuning, demonstrating strong transfer across benchmark datasets.",
    relevanceReason:
      "基于预训练 ViT 的迁移学习方案，代表当前 Transformer 检测的主流范式。",
    reviewCategory: "Transformer 深度伪造检测",
    supportedClaim:
      "预训练 Vision Transformer 经少量微调即可在多个基准数据集上实现稳健迁移。",
    citation:
      "Kim, D., Martin, S., & Sato, A. (2024). ViT-DFD: Vision Transformer Framework for Robust Face Forgery Detection. arXiv preprint arXiv:2406.00009.",
  },
  {
    id: "10",
    title: "Spectral Inconsistency Network for Spatial-Frequency Deepfake Detection",
    authors: "Laura Bennett, Feng Wu, Carlos Mendez",
    year: 2023,
    arxivLink: "https://arxiv.org/abs/2310.00010",
    label: "strong",
    abstract:
      "We introduce a spectral inconsistency network that compares local spatial patches with their frequency spectra to detect manipulation-induced spectral anomalies.",
    relevanceReason:
      "从谱不一致性角度联合空间与频域信息，是空间-频域融合的重要技术路线。",
    reviewCategory: "空间-频域融合检测方法",
    supportedClaim:
      "局部空间块与其频谱的对比分析能够揭示操纵引入的谱域异常。",
    citation:
      "Bennett, L., Wu, F., & Mendez, C. (2023). Spectral Inconsistency Network for Spatial-Frequency Deepfake Detection. arXiv preprint arXiv:2310.00010.",
  },
  {
    id: "11",
    title: "A Survey of Deep Learning Methods for Deepfake Detection",
    authors: "John Adams, Helen Clark, Peter Nguyen",
    year: 2020,
    arxivLink: "https://arxiv.org/abs/2009.00011",
    label: "extended",
    abstract:
      "This survey comprehensively reviews deep learning approaches for deepfake detection, covering spatial, frequency, and temporal analysis methods.",
    relevanceReason:
      "综述性文献，适合作为深度伪造检测领域的方法全景参考。",
    reviewCategory: "深度伪造检测综述",
    supportedClaim:
      "深度学习检测方法已从单一空间域分析逐步扩展到频域与时序多模态融合。",
    citation:
      "Adams, J., Clark, H., & Nguyen, P. (2020). A Survey of Deep Learning Methods for Deepfake Detection. arXiv preprint arXiv:2009.00011.",
  },
  {
    id: "12",
    title: "FaceForensics++: Learning to Detect Manipulated Facial Videos",
    authors: "Andreas Rossler, Davide Cozzolino, Luisa Verdoliva",
    year: 2019,
    arxivLink: "https://arxiv.org/abs/1901.00012",
    label: "extended",
    abstract:
      "FaceForensics++ introduces a large-scale benchmark for face forgery detection with multiple manipulation methods and compression levels.",
    relevanceReason:
      "经典基准数据集论文，为 face forgery detection 实验评估提供基础引用。",
    reviewCategory: "基准数据集与评估",
    supportedClaim:
      "大规模多操纵方式基准是评估深度伪造检测器泛化能力的基础平台。",
    citation:
      "Rossler, A., Cozzolino, D., & Verdoliva, L. (2019). FaceForensics++: Learning to Detect Manipulated Facial Videos. arXiv preprint arXiv:1901.00012.",
  },
  {
    id: "13",
    title: "MesoNet: A Compact Facial Forgery Detection Network",
    authors: "Darius Afchar, Vincent Nozick, Junichi Yamagishi",
    year: 2018,
    arxivLink: "https://arxiv.org/abs/1803.00013",
    label: "extended",
    abstract:
      "MesoNet proposes a lightweight mesoscopic architecture for detecting face manipulation with low computational cost and competitive accuracy.",
    relevanceReason:
      "早期经典轻量检测网络，适合在综述中对比传统 CNN 基线方法。",
    reviewCategory: "经典 CNN 检测方法",
    supportedClaim:
      "轻量级 mesoscopic 架构可在较低计算成本下实现有竞争力的伪造检测性能。",
    citation:
      "Afchar, D., Nozick, V., & Yamagishi, J. (2018). MesoNet: A Compact Facial Forgery Detection Network. arXiv preprint arXiv:1803.00013.",
  },
  {
    id: "14",
    title: "XceptionNet: Deep Learning for Face Manipulation Detection",
    authors: "Andreas Rossler, Davide Cozzolino, Luisa Verdoliva",
    year: 2019,
    arxivLink: "https://arxiv.org/abs/1902.00014",
    label: "extended",
    abstract:
      "XceptionNet adapts the Xception architecture for binary face manipulation detection, establishing a strong baseline on FaceForensics++.",
    relevanceReason:
      "FaceForensics++ 上的经典基线方法，扩展阅读有助于理解检测器演进脉络。",
    reviewCategory: "经典 CNN 检测方法",
    supportedClaim:
      "Xception 架构经适配后成为面部操纵检测领域广泛使用的强基线模型。",
    citation:
      "Rossler, A., Cozzolino, D., & Verdoliva, L. (2019). XceptionNet: Deep Learning for Face Manipulation Detection. arXiv preprint arXiv:1902.00014.",
  },
  {
    id: "15",
    title: "Self-Blended Images for Generalizable Deepfake Detection",
    authors: "Hyeonseong Nam, Sunjae Yoon, Seong-Geon Kim",
    year: 2022,
    arxivLink: "https://arxiv.org/abs/2204.00015",
    label: "extended",
    abstract:
      "SBI generates synthetic training samples through self-blending to improve detector generalization to unseen deepfake types.",
    relevanceReason:
      "数据增强视角的泛化方案，与 cross-dataset generalization 主题相关但侧重训练策略。",
    reviewCategory: "数据增强与泛化",
    supportedClaim:
      "自混合图像生成策略可合成多样化训练样本，提升对未知伪造类型的泛化能力。",
    citation:
      "Nam, H., Yoon, S., & Kim, S.-G. (2022). Self-Blended Images for Generalizable Deepfake Detection. arXiv preprint arXiv:2204.00015.",
  },
  {
    id: "16",
    title: "Multi-Attentional Deepfake Detection with Texture and Frequency Cues",
    authors: "Grace Taylor, Hiroshi Nakamura, Elena Popov",
    year: 2023,
    arxivLink: "https://arxiv.org/abs/2307.00016",
    label: "extended",
    abstract:
      "This method applies multi-head attention over both spatial texture maps and frequency spectrograms for complementary forgery cue extraction.",
    relevanceReason:
      "多注意力融合纹理与频域线索，与空间-频域融合相关但架构侧重注意力机制。",
    reviewCategory: "注意力机制检测方法",
    supportedClaim:
      "多头注意力可并行提取空间纹理与频谱特征中的互补伪造线索。",
    citation:
      "Taylor, G., Nakamura, H., & Popov, E. (2023). Multi-Attentional Deepfake Detection with Texture and Frequency Cues. arXiv preprint arXiv:2307.00016.",
  },
  {
    id: "17",
    title: "Detecting Deepfakes with Local Texture Descriptors and Global Context",
    authors: "Brian Hughes, Mei Lin, Antonio Ruiz",
    year: 2021,
    arxivLink: "https://arxiv.org/abs/2103.00017",
    label: "extended",
    abstract:
      "Combining local texture descriptors with global context modeling, this approach detects forgery artifacts at multiple semantic levels.",
    relevanceReason:
      "局部纹理与全局上下文结合，可作为伪造伪影检测方向的补充阅读。",
    reviewCategory: "伪造伪影检测",
    supportedClaim:
      "多语义层次的局部-全局特征联合有助于捕获不同粒度的伪造痕迹。",
    citation:
      "Hughes, B., Lin, M., & Ruiz, A. (2021). Detecting Deepfakes with Local Texture Descriptors and Global Context. arXiv preprint arXiv:2103.00017.",
  },
  {
    id: "18",
    title: "EfficientNet-Based Deepfake Detection with Progressive Training",
    authors: "Samantha Reed, Yusuf Ali, Nina Berg",
    year: 2022,
    arxivLink: "https://arxiv.org/abs/2208.00018",
    label: "extended",
    abstract:
      "An EfficientNet backbone with progressive training schedule achieves competitive deepfake detection performance with reduced training cost.",
    relevanceReason:
      "EfficientNet 基线的渐进训练方案，适合作为工程实现层面的扩展参考。",
    reviewCategory: "高效检测架构",
    supportedClaim:
      "渐进式训练策略可在降低训练成本的同时保持有竞争力的检测性能。",
    citation:
      "Reed, S., Ali, Y., & Berg, N. (2022). EfficientNet-Based Deepfake Detection with Progressive Training. arXiv preprint arXiv:2208.00018.",
  },
  {
    id: "19",
    title: "Contrastive Learning for Robust Deepfake Detection Across Domains",
    authors: "Victor Stein, Amara Okafor, Li Qiang",
    year: 2024,
    arxivLink: "https://arxiv.org/abs/2405.00019",
    label: "extended",
    abstract:
      "A contrastive learning framework learns domain-agnostic representations that improve deepfake detector robustness across diverse source and target domains.",
    relevanceReason:
      "对比学习用于域泛化，与 cross-dataset generalization 相关但方法路线不同。",
    reviewCategory: "对比学习与泛化",
    supportedClaim:
      "对比学习可学习域无关表征，增强检测器在异构数据集间的鲁棒性。",
    citation:
      "Stein, V., Okafor, A., & Qiang, L. (2024). Contrastive Learning for Robust Deepfake Detection Across Domains. arXiv preprint arXiv:2405.00019.",
  },
  {
    id: "20",
    title: "Interpretable Deepfake Detection via Grad-CAM and Frequency Visualization",
    authors: "Chloe Wright, Marco Rossi, Jin Park",
    year: 2023,
    arxivLink: "https://arxiv.org/abs/2312.00020",
    label: "extended",
    abstract:
      "This work combines Grad-CAM spatial saliency maps with frequency-domain visualizations to provide interpretable explanations for deepfake detection decisions.",
    relevanceReason:
      "可解释性分析结合频域可视化，适合作为研究方法论层面的扩展阅读。",
    reviewCategory: "可解释性与可视化",
    supportedClaim:
      "Grad-CAM 与频域可视化结合可为深度伪造检测决策提供可解释的证据。",
    citation:
      "Wright, C., Rossi, M., & Park, J. (2023). Interpretable Deepfake Detection via Grad-CAM and Frequency Visualization. arXiv preprint arXiv:2312.00020.",
  },
];
