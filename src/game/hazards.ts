import * as THREE from 'three';
import { HazardSpec, LevelId } from '../types/game';
import { ProceduralTextureSet } from './textures';

export const LEVEL_HAZARDS: Record<LevelId, HazardSpec[]> = {
  1: [
    // Phòng khách (3)
    {
      id: 'lr_overload',
      levelId: 1,
      name: 'Ổ cắm quá tải đánh tia lửa điện',
      roomName: 'Phòng khách',
      actionHint: 'Ngắt nguồn điện hoặc dùng bình khí CO2 dập tia lửa',
      effectType: 'spark',
      position: [-3.95, 0.42, 1.0],
      validTools: ['co2', 'breaker'],
      dangerousTools: ['water', 'hand'],
      dangerWarning:
        'NGUY HIỂM ĐIỆN GIẬT! Không tạt nước hay chạm tay trần vào ổ cắm đang đánh tia lửa. Hãy dùng Bình CO2 [2] hoặc Gạt cầu dao [6]!',
      wrongToolHint:
        'Dụng cụ này không xử lý được chập điện! Hãy chọn Bình CO2 [2] hoặc Gạt cầu dao điện [6].',
      resolvedMessage:
        'Đã xử lý ổ cắm quá tải an toàn! Luôn tránh cắm quá nhiều thiết bị công suất lớn vào một ổ điện.',
      holdDuration: 1.6,
    },
    {
      id: 'lr_exposed_wire',
      levelId: 1,
      name: 'Dây điện hở chạm chập gần ghế salon',
      roomName: 'Phòng khách',
      actionHint: 'Ngắt cầu dao điện hoặc phun CO2 cách ly chập điện',
      effectType: 'spark',
      position: [2.4, 0.25, 3.8],
      validTools: ['breaker', 'co2'],
      dangerousTools: ['water', 'hand'],
      dangerWarning:
        'NGUY HIỂM! Dây điện trần đang có dòng điện cao áp — nước và tay không gây điện giật chết người! Chọn Cầu dao [6] hoặc Bình CO2 [2].',
      wrongToolHint:
        'Cần ngắt nguồn điện hoặc dập cháy điện an toàn bằng Gạt cầu dao [6] hoặc Bình CO2 [2].',
      resolvedMessage:
        'Đã cô lập dây điện hở an toàn! Thường xuyên kiểm tra vỏ bọc dây dẫn để phòng chập mạch.',
      holdDuration: 1.5,
    },
    {
      id: 'lr_tv_cloth',
      levelId: 1,
      name: 'Tivi phủ khăn đang quá nhiệt bốc khói',
      roomName: 'Phòng khách',
      actionHint: 'Dùng bình CO2 hoặc ngắt cầu dao điện để xử lý tivi bốc khói',
      effectType: 'smoke',
      position: [-3.85, 1.18, 2.55],
      validTools: ['co2', 'breaker'],
      dangerousTools: ['water'],
      dangerWarning:
        'NGUY HIỂM! Tạt nước vào tivi đang cắm điện gây nổ tụ và điện giật! Hãy dùng Bình CO2 [2] hoặc Gạt cầu dao [6].',
      wrongToolHint:
        'Thiết bị điện tử đang quá nhiệt! Hãy chọn Bình CO2 [2] hoặc Gạt cầu dao [6].',
      resolvedMessage:
        'Đã xử lý tivi bốc khói! Không phủ khăn vải lên khe tản nhiệt của thiết bị điện tử.',
      holdDuration: 1.7,
    },
    // Nhà bếp (3)
    {
      id: 'kt_gas_stove',
      levelId: 1,
      name: 'Bếp gas bật lửa lớn không người trông',
      roomName: 'Nhà bếp',
      actionHint: 'Dùng tay vặn tắt nút bếp và khóa van bình gas',
      effectType: 'fire',
      position: [8.55, 1.08, 1.15],
      validTools: ['hand'],
      dangerousTools: ['water'],
      dangerWarning:
        'NGUY HIỂM! Dội nước làm tắt lửa nhưng khí gas vẫn phun ra gây nổ khí! Hãy chọn Tay không [1] để vặn tắt bếp.',
      wrongToolHint:
        'Hãy chọn Tay không [1] để trực tiếp vặn tắt núm bếp gas an toàn.',
      resolvedMessage:
        'Đã tắt bếp gas kịp thời! Tuyệt đối không rời khỏi bếp khi đang đun nấu.',
      holdDuration: 1.4,
    },
    {
      id: 'kt_gas_hose',
      levelId: 1,
      name: 'Dây dẫn gas bị hở rò rỉ khí',
      roomName: 'Nhà bếp',
      actionHint: 'Khóa ngay van bình gas bằng tay hoặc khăn ướt',
      effectType: 'gas_leak',
      position: [8.35, 0.58, 2.95],
      validTools: ['hand', 'wet_cloth'],
      dangerousTools: ['breaker'],
      dangerWarning:
        'CẢNH BÁO CHÁY NỔ! Thao tác công tắc điện gần vùng rò rỉ gas dễ phát sinh tia lửa gây nổ! Hãy chọn Tay không [1] khóa van bình gas.',
      wrongToolHint:
        'Cần khóa chặt van bình gas ngay lập tức! Hãy chọn Tay không [1] hoặc Khăn ướt [5].',
      resolvedMessage:
        'Đã khóa van bình gas an toàn! Khi ngửi thấy mùi gas, khóa van và mở tung cửa sổ, không bật công tắc điện.',
      holdDuration: 1.6,
    },
    {
      id: 'kt_oil_pan',
      levelId: 1,
      name: 'Chảo dầu sôi đang bùng lửa dữ dội',
      roomName: 'Nhà bếp',
      actionHint: 'Úp kín nắp vung nồi lên chảo dầu để cắt oxy',
      effectType: 'oil_fire',
      position: [8.55, 1.12, -0.35],
      validTools: ['lid', 'abc'],
      dangerousTools: ['water'],
      dangerWarning:
        'CỰC KỲ NGUY HIỂM! Tạt nước vào chảo dầu sôi khiến dầu bắn tung tóe và tạo quả cầu lửa! Hãy chọn Nắp vung nồi [4] úp kín chảo!',
      wrongToolHint:
        'Cháy dầu mỡ cần cắt oxy! Hãy chọn Nắp vung nồi [4] (hoặc Bình bột ABC [3]).',
      resolvedMessage:
        'Tuyệt vời! Úp nắp vung giúp cắt nguồn oxy dập tắt chảo dầu cháy ngay lập tức mà không làm dầu bắn ra ngoài.',
      holdDuration: 1.6,
    },
    // Phòng ngủ chính & Phòng ngủ phụ (2)
    {
      id: 'br1_phone_pillow',
      levelId: 1,
      name: 'Điện thoại & pin dự phòng sạc dưới chăn gối bốc khói',
      roomName: 'Phòng ngủ chính',
      actionHint: 'Dùng bình bột ABC hoặc CO2 dập pin nóng bốc khói',
      effectType: 'smoke',
      position: [-6.4, 0.78, -4.75],
      validTools: ['abc', 'co2', 'breaker'],
      dangerousTools: ['water'],
      dangerWarning:
        'NGUY HIỂM! Thiết bị đang cắm sạc điện, tạt nước gây chập nổ pin lithium! Hãy dùng Bình bột ABC [3] hoặc Bình CO2 [2].',
      wrongToolHint:
        'Pin sạc đang bốc khói dưới chăn gối! Chọn Bình bột ABC [3], Bình CO2 [2] hoặc Cầu dao [6].',
      resolvedMessage:
        'Đã xử lý an toàn! Tuyệt đối không đặt điện thoại, pin dự phòng dưới chăn gối khi đang sạc.',
      holdDuration: 1.7,
    },
    {
      id: 'br2_swollen_charger',
      levelId: 1,
      name: 'Củ sạc phồng nóng đánh tia lửa trên bàn học',
      roomName: 'Phòng ngủ phụ',
      actionHint: 'Ngắt cầu dao điện hoặc dùng bình CO2 xử lý củ sạc chập',
      effectType: 'spark',
      position: [-8.65, 0.95, 2.4],
      validTools: ['breaker', 'co2'],
      dangerousTools: ['water', 'hand'],
      dangerWarning:
        'NGUY HIỂM! Củ sạc phồng có nguy cơ nổ và giật điện nếu chạm tay trần hay tạt nước! Hãy chọn Gạt cầu dao [6] hoặc Bình CO2 [2].',
      wrongToolHint:
        'Hãy chọn Gạt cầu dao điện [6] hoặc Bình CO2 [2] để xử lý an toàn.',
      resolvedMessage:
        'Đã cô lập củ sạc hỏng! Luôn dùng sạc chính hãng và rút khỏi ổ cắm khi không sử dụng.',
      holdDuration: 1.5,
    },
    // Khu vực bàn thờ (1)
    {
      id: 'altar_incense',
      levelId: 1,
      name: 'Nhang nến cháy bén vào rèm cửa và vàng mã',
      roomName: 'Khu vực bàn thờ',
      actionHint: 'Dùng bình bột ABC hoặc khăn ướt dập tắt ngọn lửa',
      effectType: 'fire',
      position: [0.25, 1.38, -0.95],
      validTools: ['abc', 'wet_cloth'],
      dangerousTools: ['lid'],
      dangerWarning:
        'Không thể dùng nắp vung nồi cho rèm cửa đang cháy! Hãy nhanh chóng chọn Bình bột ABC [3] hoặc Khăn ướt [5].',
      wrongToolHint:
        'Hãy chọn Bình bột ABC [3] hoặc Khăn ướt [5] để dập lửa trên bàn thờ và rèm vải.',
      resolvedMessage:
        'Đã dập lửa bàn thờ an toàn! Không để vàng mã, rèm cửa gần bát hương và nến đang cháy.',
      holdDuration: 1.8,
    },
    // Ban công (2)
    {
      id: 'bal_wet_outlet',
      levelId: 1,
      name: 'Ổ điện ẩm ướt sát máy giặt bị rò điện',
      roomName: 'Ban công',
      actionHint: 'Gạt cầu dao điện để ngắt nguồn khu vực ẩm ướt',
      effectType: 'spark',
      position: [8.8, 1.02, -4.6],
      validTools: ['breaker', 'co2'],
      dangerousTools: ['water', 'hand'],
      dangerWarning:
        'NGUY HIỂM ĐIỆN GIẬT CỰC CAO! Sàn đang đọng nước, tuyệt đối không chạm tay trần hoặc tạt thêm nước! Hãy Gạt cầu dao [6].',
      wrongToolHint:
        'Khu vực có nước dẫn điện! Hãy chọn Gạt cầu dao điện [6] để cắt nguồn điện trước.',
      resolvedMessage:
        'Đã cắt nguồn điện khu vực máy giặt! Ổ cắm ngoài ban công cần có nắp che chống nước.',
      holdDuration: 1.5,
    },
    {
      id: 'bal_cigarette',
      levelId: 1,
      name: 'Tàn thuốc đỏ rực làm cháy thùng carton',
      roomName: 'Ban công',
      actionHint: 'Dùng xô nước, khăn ướt hoặc bình bột ABC dập lửa',
      effectType: 'fire',
      position: [5.5, 0.52, -5.75],
      validTools: ['water', 'wet_cloth', 'abc'],
      dangerousTools: [],
      dangerWarning: 'Hãy dùng dụng cụ dập lửa chất rắn thích hợp!',
      wrongToolHint:
        'Đám cháy thùng giấy không có điện hay dầu mỡ — dùng Xô nước [7], Khăn ướt [5] hoặc Bình bột ABC [3].',
      resolvedMessage:
        'Đã dập tắt tàn thuốc và thùng giấy cháy! Luôn dập tắt hoàn toàn tàn thuốc trước khi bỏ đi.',
      holdDuration: 1.6,
    },
    // Cửa chính (1)
    {
      id: 'door_obstacles',
      levelId: 1,
      name: 'Đồ đạc chất đống chắn cửa thoát nạn',
      roomName: 'Cửa chính',
      actionHint: 'Dùng tay dọn dẹp gọn gàng giải phóng cửa thoát nạn',
      effectType: 'obstacle',
      position: [0.0, 0.65, 6.45],
      validTools: ['hand'],
      dangerousTools: [],
      dangerWarning: 'Hãy dùng tay di chuyển đồ đạc khỏi lối thoát nạn!',
      wrongToolHint:
        'Để dọn đồ đạc chắn cửa thoát nạn, hãy chọn Tay không [1].',
      resolvedMessage:
        'Lối thoát nạn đã thông thoáng! Không bao giờ để thùng giấy, xe đạp hay tủ giày chắn cửa ra vào.',
      holdDuration: 1.6,
    },
  ],

  // Màn 2: Tầng hầm xe điện (6 nguy cơ)
  2: [
    {
      id: 'bm_ebike_battery',
      levelId: 2,
      name: 'Pin xe máy điện sạc qua đêm bốc khói bùng lửa',
      roomName: 'Khu sạc xe điện A',
      actionHint: 'Phun bình bột ABC hoặc CO2 dập đám cháy pin xe điện',
      effectType: 'fire',
      position: [-5.6, 0.85, 2.2],
      validTools: ['abc', 'co2'],
      dangerousTools: ['water'],
      dangerWarning:
        'NGUY HIỂM! Xe đang cắm điện lưới 220V, tạt nước gây điện giật! Hãy dùng Bình bột ABC [3] hoặc Bình CO2 [2].',
      wrongToolHint:
        'Hãy chọn Bình bột ABC [3] hoặc Bình CO2 [2] để dập cháy xe điện đang sạc.',
      resolvedMessage:
        'Đã khống chế đám cháy xe điện! Không sạc xe điện qua đêm không giám sát và dùng sạc chuẩn.',
      holdDuration: 1.9,
    },
    {
      id: 'bm_charger_overheat',
      levelId: 2,
      name: 'Ổ cắm chia tải 5 xe điện bị nóng chảy đánh tia lửa',
      roomName: 'Khu sạc xe điện B',
      actionHint: 'Gạt cầu dao ngắt điện hoặc dùng bình CO2',
      effectType: 'spark',
      position: [5.9, 1.15, 2.6],
      validTools: ['breaker', 'co2'],
      dangerousTools: ['water', 'hand'],
      dangerWarning:
        'NGUY HIỂM ĐIỆN GIẬT! Tuyệt đối không dùng nước hay tay trần với ổ sạc công suất lớn đang chập! Chọn Cầu dao [6] hoặc CO2 [2].',
      wrongToolHint:
        'Chọn Gạt cầu dao [6] hoặc Bình CO2 [2] để ngắt và dập chập điện.',
      resolvedMessage:
        'Đã ngắt nguồn ổ sạc quá tải! Mỗi trạm sạc cần aptomat riêng và giới hạn số xe cắm cùng lúc.',
      holdDuration: 1.6,
    },
    {
      id: 'bm_oil_rag',
      levelId: 2,
      name: 'Giẻ lau thấm xăng dầu bốc cháy gần góc sửa xe',
      roomName: 'Khu kỹ thuật hầm',
      actionHint: 'Dùng bình bột ABC hoặc CO2 dập cháy xăng dầu',
      effectType: 'oil_fire',
      position: [-5.8, 0.45, -4.4],
      validTools: ['abc', 'co2', 'lid'],
      dangerousTools: ['water'],
      dangerWarning:
        'NGUY HIỂM! Xăng dầu nhẹ hơn nước — tạt nước làm đám cháy loang rộng ra khắp sàn hầm! Dùng Bình bột ABC [3] hoặc CO2 [2].',
      wrongToolHint:
        'Cháy xăng dầu cần Bình bột ABC [3] hoặc Bình CO2 [2] để cách ly oxy.',
      resolvedMessage:
        'Đã dập tắt đám cháy xăng dầu! Luôn thu gom giẻ dính dầu mỡ vào thùng kim loại có nắp đậy.',
      holdDuration: 1.7,
    },
    {
      id: 'bm_elec_cabinet',
      levelId: 2,
      name: 'Tủ điện tổng tầng hầm phát tia hồ quang',
      roomName: 'Tường kỹ thuật phía Bắc',
      actionHint: 'Phun bình khí CO2 hoặc gạt cầu dao điện cắt nguồn',
      effectType: 'spark',
      position: [0.0, 1.4, -7.2],
      validTools: ['co2', 'breaker'],
      dangerousTools: ['water', 'hand'],
      dangerWarning:
        'NGUY HIỂM CAO ÁP! Tạt nước vào tủ điện tổng gây nổ hồ quang điện! Dùng ngay Bình CO2 [2] hoặc Gạt cầu dao [6].',
      wrongToolHint:
        'Tủ điện đang chập cháy! Chọn Bình CO2 [2] hoặc Gạt cầu dao [6].',
      resolvedMessage:
        'Đã xử lý an toàn tủ điện tầng hầm! Bình khí CO2 không để lại cặn bột ăn mòn linh kiện điện.',
      holdDuration: 1.8,
    },
    {
      id: 'bm_cardboard_pile',
      levelId: 2,
      name: 'Đống thùng carton cạnh cột sạc bắt lửa cháy lan',
      roomName: 'Lối đi giữa hầm',
      actionHint: 'Dùng bình bột ABC, xô nước hoặc khăn ướt dập lửa',
      effectType: 'fire',
      position: [5.5, 0.65, -3.9],
      validTools: ['abc', 'water', 'wet_cloth'],
      dangerousTools: [],
      dangerWarning: 'Hãy dùng bình chữa cháy hoặc nước để dập đám cháy giấy!',
      wrongToolHint:
        'Đám cháy giấy carton — hãy dùng Bình bột ABC [3] hoặc Xô nước [7].',
      resolvedMessage:
        'Đã dập tắt đống thùng carton! Không tập kết vật liệu dễ cháy trong khu vực để xe tầng hầm.',
      holdDuration: 1.6,
    },
    {
      id: 'bm_exit_blocked',
      levelId: 2,
      name: 'Vật cản & thùng hàng đỗ chắn cửa thoát hiểm tầng hầm',
      roomName: 'Cửa thoát hiểm hầm',
      actionHint: 'Dùng tay di chuyển vật cản giải phóng cửa EXIT',
      effectType: 'obstacle',
      position: [0.0, 0.72, -1.2],
      validTools: ['hand'],
      dangerousTools: [],
      dangerWarning: 'Dùng tay không để dọn lối thoát hiểm!',
      wrongToolHint: 'Chọn Tay không [1] để di chuyển vật cản khỏi lối thoát hiểm.',
      resolvedMessage:
        'Đã mở thông lối thoát hiểm tầng hầm! Luôn giữ khu vực trước cửa EXIT trống hoàn toàn.',
      holdDuration: 1.5,
    },
  ],

  // Màn 3: Hành lang thoát nạn (6 nguy cơ)
  3: [
    {
      id: 'hl_riser_fire',
      levelId: 3,
      name: 'Hộp kỹ thuật điện hành lang chập cháy bốc khói',
      roomName: 'Hành lang tầng 8 – Đoạn Nam',
      actionHint: 'Dùng bình CO2 hoặc gạt cầu dao điện xử lý hộp kỹ thuật',
      effectType: 'spark',
      position: [-2.15, 1.38, 6.2],
      validTools: ['co2', 'breaker'],
      dangerousTools: ['water', 'hand'],
      dangerWarning:
        'NGUY HIỂM! Không tạt nước vào trục kỹ thuật điện đang chập! Hãy chọn Bình CO2 [2] hoặc Gạt cầu dao [6].',
      wrongToolHint:
        'Trục kỹ thuật điện cần Bình CO2 [2] hoặc Gạt cầu dao [6].',
      resolvedMessage:
        'Đã khống chế sự cố hộp kỹ thuật điện! Đóng kín cửa hộp kỹ thuật chống cháy lan theo trục đứng.',
      holdDuration: 1.7,
    },
    {
      id: 'hl_shoe_cabinet',
      levelId: 3,
      name: 'Tủ giày gỗ & bìa carton đặt ngoài hành lang bốc cháy',
      roomName: 'Trước căn hộ 802',
      actionHint: 'Dùng bình bột ABC hoặc xô nước dập lửa chất rắn',
      effectType: 'fire',
      position: [2.0, 0.75, 2.8],
      validTools: ['abc', 'water'],
      dangerousTools: [],
      dangerWarning: 'Hãy dùng Bình bột ABC [3] hoặc Xô nước [7] dập đám cháy gỗ!',
      wrongToolHint:
        'Đám cháy tủ gỗ và giấy — hãy dùng Bình bột ABC [3] hoặc Xô nước [7].',
      resolvedMessage:
        'Đã dập tắt đám cháy tủ giày! Không kê tủ gỗ hay vật dụng cá nhân lấn chiếm hành lang chung.',
      holdDuration: 1.7,
    },
    {
      id: 'hl_smoke_curtain',
      levelId: 3,
      name: 'Đám cháy âm ỉ tỏa khói dày đặc che khuất hành lang',
      roomName: 'Giữa hành lang tầng 8',
      actionHint: 'Dùng khăn ướt dập và chặn khói độc hoặc bình bột ABC',
      effectType: 'smoke',
      position: [-1.8, 0.65, -0.8],
      validTools: ['wet_cloth', 'abc'],
      dangerousTools: [],
      dangerWarning: 'Cẩn thận ngạt khói! Dùng Khăn ướt [5] hoặc Bình bột ABC [3].',
      wrongToolHint:
        'Khói độc dày đặc! Hãy chọn Khăn ướt [5] (che mũi miệng & phủ dập nguồn khói) hoặc Bình bột ABC [3].',
      resolvedMessage:
        'Đã kiểm soát nguồn khói! Khi thoát nạn trong khói, dùng khăn ướt bịt mũi miệng và cúi thấp người.',
      holdDuration: 1.7,
    },
    {
      id: 'hl_votive_burn',
      levelId: 3,
      name: 'Thùng đốt vàng mã đặt trái phép ngoài hành lang bùng lửa',
      roomName: 'Trước căn hộ 805',
      actionHint: 'Dùng xô nước, khăn ướt hoặc bình bột ABC dập tắt hoàn toàn',
      effectType: 'fire',
      position: [1.9, 0.52, -4.4],
      validTools: ['water', 'abc', 'wet_cloth'],
      dangerousTools: [],
      dangerWarning: 'Dùng Xô nước [7], Khăn ướt [5] hoặc Bình bột ABC [3]!',
      wrongToolHint:
        'Hãy chọn Xô nước [7], Bình bột ABC [3] hoặc Khăn ướt [5] để dập thùng hóa vàng.',
      resolvedMessage:
        'Đã dập tắt thùng hóa vàng! Chỉ đốt vàng mã tại khu vực quy định có giám sát ngoài trời.',
      holdDuration: 1.6,
    },
    {
      id: 'hl_blocked_stairs',
      levelId: 3,
      name: 'Bàn ghế cũ chất đống chắn cửa cầu thang thoát nạn',
      roomName: 'Cửa cầu thang bộ',
      actionHint: 'Dùng tay không dọn gọn bàn ghế mở thông lối thoát nạn',
      effectType: 'obstacle',
      position: [-0.8, 0.65, -7.8],
      validTools: ['hand'],
      dangerousTools: [],
      dangerWarning: 'Chọn Tay không [1] để dọn đồ chắn cầu thang!',
      wrongToolHint: 'Hãy chọn Tay không [1] để dọn gọn bàn ghế khỏi lối thoát hiểm.',
      resolvedMessage:
        'Đã giải phóng cửa cầu thang bộ! Cầu thang thoát nạn phải luôn thông thoáng 24/7.',
      holdDuration: 1.5,
    },
    {
      id: 'hl_fire_door_wedge',
      levelId: 3,
      name: 'Gạch chèn làm hở cửa ngăn cháy buồng thang bộ',
      roomName: 'Buồng thang thoát nạn EXIT',
      actionHint: 'Dùng tay rút cục gạch để cửa ngăn cháy tự đóng kín ngăn khói',
      effectType: 'obstacle',
      position: [1.25, 0.35, -10.2],
      validTools: ['hand'],
      dangerousTools: [],
      dangerWarning: 'Chọn Tay không [1] để gỡ cục gạch chèn cửa ngăn cháy!',
      wrongToolHint:
        'Hãy chọn Tay không [1] để nhấc cục gạch giúp cửa ngăn cháy đóng kín.',
      resolvedMessage:
        'Cửa ngăn cháy đã đóng kín! Không bao giờ chèn cửa chống cháy để tránh khói độc tràn vào buồng thang.',
      holdDuration: 1.4,
    },
  ],
};

interface ParticleSlot {
  sprite: THREE.Sprite;
  phase: number;
  speed: number;
  baseOffset: THREE.Vector3;
  kind: 'fire' | 'smoke' | 'spark' | 'gas';
}

export class HazardRuntime {
  public readonly spec: HazardSpec;
  public readonly root = new THREE.Group();
  public readonly hitbox: THREE.Mesh;
  public readonly propGroup = new THREE.Group();
  private readonly highlightRing: THREE.Mesh;
  private readonly glowLight: THREE.PointLight | null = null;
  private readonly particles: ParticleSlot[] = [];

  public progress = 0;
  public resolved = false;
  public flareTimer = 0;
  public isAimed = false;

  private readonly geometries: THREE.BufferGeometry[] = [];
  private readonly materials: THREE.Material[] = [];

  constructor(
    spec: HazardSpec,
    textures: ProceduralTextureSet,
    withPointLight: boolean,
  ) {
    this.spec = spec;
    this.root.position.set(spec.position[0], spec.position[1], spec.position[2]);
    this.root.add(this.propGroup);

    // Simplified invisible proxy hitbox for high-performance raycasting
    const hitGeo = new THREE.BoxGeometry(1.15, 1.15, 1.15);
    const hitMat = new THREE.MeshBasicMaterial({ visible: false });
    this.geometries.push(hitGeo);
    this.materials.push(hitMat);
    this.hitbox = new THREE.Mesh(hitGeo, hitMat);
    this.hitbox.userData.hazardId = spec.id;
    this.hitbox.position.set(0, 0.25, 0);
    this.root.add(this.hitbox);

    // Glowing indicator ring that lights up clearly when aimed at or active
    const ringGeo = new THREE.RingGeometry(0.38, 0.48, 28);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xf97316,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    });
    this.geometries.push(ringGeo);
    this.materials.push(ringMat);
    this.highlightRing = new THREE.Mesh(ringGeo, ringMat);
    this.highlightRing.rotation.x = -Math.PI / 2;
    this.highlightRing.position.set(0, -spec.position[1] + 0.03, 0);
    this.root.add(this.highlightRing);

    // Local warm/blue flickering point light for dramatic fire/spark feel
    if (withPointLight && spec.effectType !== 'obstacle') {
      const lightColor =
        spec.effectType === 'spark'
          ? 0x60a5fa
          : spec.effectType === 'gas_leak'
            ? 0x86efac
            : 0xff6b1a;
      this.glowLight = new THREE.PointLight(lightColor, 2.2, 5.2, 2);
      this.glowLight.position.set(0, 0.42, 0);
      this.root.add(this.glowLight);
    }

    // Build particles matching hazard type
    this.createParticles(textures);
  }

  private createParticles(textures: ProceduralTextureSet): void {
    const type = this.spec.effectType;
    if (type === 'obstacle') return;

    if (type === 'fire' || type === 'oil_fire') {
      const fireCount = type === 'oil_fire' ? 12 : 9;
      for (let i = 0; i < fireCount; i++) {
        const mat = new THREE.SpriteMaterial({
          map: textures.fireParticle,
          color: i % 2 === 0 ? 0xffb703 : 0xff5400,
          transparent: true,
          opacity: 0.9,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        this.materials.push(mat);
        const sprite = new THREE.Sprite(mat);
        this.root.add(sprite);
        this.particles.push({
          sprite,
          phase: Math.random() * Math.PI * 2,
          speed: 2.2 + Math.random() * 1.8,
          baseOffset: new THREE.Vector3(
            (Math.random() - 0.5) * 0.34,
            0.05 + Math.random() * 0.22,
            (Math.random() - 0.5) * 0.34,
          ),
          kind: 'fire',
        });
      }
      for (let i = 0; i < 6; i++) {
        const mat = new THREE.SpriteMaterial({
          map: textures.smokeParticle,
          color: 0x52525b,
          transparent: true,
          opacity: 0.45,
          depthWrite: false,
        });
        this.materials.push(mat);
        const sprite = new THREE.Sprite(mat);
        this.root.add(sprite);
        this.particles.push({
          sprite,
          phase: Math.random() * 6.28,
          speed: 0.9 + Math.random() * 0.5,
          baseOffset: new THREE.Vector3(
            (Math.random() - 0.5) * 0.28,
            0.45,
            (Math.random() - 0.5) * 0.28,
          ),
          kind: 'smoke',
        });
      }
    } else if (type === 'spark') {
      for (let i = 0; i < 10; i++) {
        const mat = new THREE.SpriteMaterial({
          map: textures.sparkParticle,
          color: i % 2 === 0 ? 0x93c5fd : 0xfde047,
          transparent: true,
          opacity: 0.95,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        this.materials.push(mat);
        const sprite = new THREE.Sprite(mat);
        this.root.add(sprite);
        this.particles.push({
          sprite,
          phase: Math.random() * 6.28,
          speed: 4.5 + Math.random() * 3.5,
          baseOffset: new THREE.Vector3(
            (Math.random() - 0.5) * 0.25,
            0.05,
            (Math.random() - 0.5) * 0.25,
          ),
          kind: 'spark',
        });
      }
      for (let i = 0; i < 4; i++) {
        const mat = new THREE.SpriteMaterial({
          map: textures.smokeParticle,
          color: 0x71717a,
          transparent: true,
          opacity: 0.35,
          depthWrite: false,
        });
        this.materials.push(mat);
        const sprite = new THREE.Sprite(mat);
        this.root.add(sprite);
        this.particles.push({
          sprite,
          phase: Math.random() * 6.28,
          speed: 0.8 + Math.random() * 0.4,
          baseOffset: new THREE.Vector3(
            (Math.random() - 0.5) * 0.16,
            0.15,
            (Math.random() - 0.5) * 0.16,
          ),
          kind: 'smoke',
        });
      }
    } else if (type === 'smoke') {
      for (let i = 0; i < 11; i++) {
        const mat = new THREE.SpriteMaterial({
          map: textures.smokeParticle,
          color: i % 3 === 0 ? 0x3f3f46 : 0x71717a,
          transparent: true,
          opacity: 0.55,
          depthWrite: false,
        });
        this.materials.push(mat);
        const sprite = new THREE.Sprite(mat);
        this.root.add(sprite);
        this.particles.push({
          sprite,
          phase: Math.random() * 6.28,
          speed: 0.75 + Math.random() * 0.55,
          baseOffset: new THREE.Vector3(
            (Math.random() - 0.5) * 0.36,
            0.12,
            (Math.random() - 0.5) * 0.36,
          ),
          kind: 'smoke',
        });
      }
      for (let i = 0; i < 3; i++) {
        const mat = new THREE.SpriteMaterial({
          map: textures.fireParticle,
          color: 0xf97316,
          transparent: true,
          opacity: 0.65,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        this.materials.push(mat);
        const sprite = new THREE.Sprite(mat);
        this.root.add(sprite);
        this.particles.push({
          sprite,
          phase: Math.random() * 6.28,
          speed: 2.0 + Math.random() * 1.2,
          baseOffset: new THREE.Vector3(
            (Math.random() - 0.5) * 0.16,
            0.06,
            (Math.random() - 0.5) * 0.16,
          ),
          kind: 'fire',
        });
      }
    } else if (type === 'gas_leak') {
      for (let i = 0; i < 9; i++) {
        const mat = new THREE.SpriteMaterial({
          map: textures.smokeParticle,
          color: 0xbef264,
          transparent: true,
          opacity: 0.45,
          depthWrite: false,
        });
        this.materials.push(mat);
        const sprite = new THREE.Sprite(mat);
        this.root.add(sprite);
        this.particles.push({
          sprite,
          phase: Math.random() * 6.28,
          speed: 2.1 + Math.random() * 1.2,
          baseOffset: new THREE.Vector3(0, 0.12, 0),
          kind: 'gas',
        });
      }
    }
  }

  public triggerFlareUp(): void {
    this.flareTimer = 1.65;
  }

  public markResolved(): void {
    this.resolved = true;
    this.progress = 1;
    this.flareTimer = 0;
    this.hitbox.visible = false;
    this.highlightRing.visible = false;
    if (this.glowLight) {
      this.glowLight.intensity = 0;
    }
    this.particles.forEach((p) => {
      p.sprite.visible = false;
    });
    if (this.spec.effectType === 'obstacle') {
      // Clear obstacles out of the way cleanly!
      this.propGroup.visible = false;
    }
  }

  public update(dt: number, elapsed: number): void {
    if (this.resolved) return;

    if (this.flareTimer > 0) {
      this.flareTimer = Math.max(0, this.flareTimer - dt);
    }

    const suppressFactor = Math.max(0.12, 1 - this.progress * 0.92);
    const flareBoost = 1 + this.flareTimer * 1.45;
    const scaleFactor = suppressFactor * flareBoost;

    // Highlight ring feedback
    const ringMat = this.highlightRing.material as THREE.MeshBasicMaterial;
    if (this.isAimed) {
      ringMat.color.setHex(this.flareTimer > 0 ? 0xef4444 : 0x38bdf8);
      ringMat.opacity = 0.85;
      const pulse = 1.08 + Math.sin(elapsed * 7) * 0.08;
      this.highlightRing.scale.set(pulse, pulse, 1);
    } else {
      ringMat.color.setHex(this.flareTimer > 0 ? 0xef4444 : 0xf97316);
      ringMat.opacity = 0.36 + Math.sin(elapsed * 3.5) * 0.12;
      this.highlightRing.scale.set(1, 1, 1);
    }

    if (this.glowLight) {
      const flicker =
        this.spec.effectType === 'spark'
          ? Math.sin(elapsed * 32 + this.spec.position[0]) > 0.35
            ? 2.6
            : 0.45
          : 1.6 + Math.sin(elapsed * 14 + this.spec.position[2]) * 0.55;
      this.glowLight.intensity = flicker * scaleFactor;
    }

    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      const t = (elapsed * p.speed + p.phase) % 1;
      if (p.kind === 'fire') {
        const rise = t * (this.spec.effectType === 'oil_fire' ? 0.95 : 0.7) * flareBoost;
        p.sprite.position.set(
          p.baseOffset.x * flareBoost + Math.sin(elapsed * 9 + p.phase) * 0.06,
          p.baseOffset.y + rise,
          p.baseOffset.z * flareBoost + Math.cos(elapsed * 8 + p.phase) * 0.06,
        );
        const s = (0.34 + (1 - t) * 0.36) * scaleFactor;
        p.sprite.scale.set(s, s * 1.25, 1);
        (p.sprite.material as THREE.SpriteMaterial).opacity = (1 - t) * 0.92;
      } else if (p.kind === 'smoke') {
        const rise = t * 1.35;
        p.sprite.position.set(
          p.baseOffset.x + Math.sin(elapsed * 2 + p.phase) * 0.14 * t,
          p.baseOffset.y + rise,
          p.baseOffset.z + Math.cos(elapsed * 1.8 + p.phase) * 0.14 * t,
        );
        const s = (0.35 + t * 0.65) * Math.max(0.4, suppressFactor);
        p.sprite.scale.set(s, s, 1);
        (p.sprite.material as THREE.SpriteMaterial).opacity =
          Math.sin(t * Math.PI) * 0.52 * suppressFactor;
      } else if (p.kind === 'spark') {
        const burst = (elapsed * p.speed + p.phase) % 1;
        const angle = p.phase * 3.1;
        const rad = burst * 0.45 * flareBoost;
        p.sprite.position.set(
          p.baseOffset.x + Math.cos(angle) * rad,
          p.baseOffset.y + Math.sin(burst * Math.PI) * 0.32 * flareBoost,
          p.baseOffset.z + Math.sin(angle) * rad,
        );
        const s = (0.14 + (1 - burst) * 0.16) * scaleFactor;
        p.sprite.scale.set(s, s, 1);
        (p.sprite.material as THREE.SpriteMaterial).opacity = (1 - burst) * 0.95;
      } else if (p.kind === 'gas') {
        const jet = t * 0.72;
        p.sprite.position.set(
          p.baseOffset.x - jet * 0.65,
          p.baseOffset.y + jet * 0.48,
          p.baseOffset.z + Math.sin(elapsed * 6 + p.phase) * 0.08,
        );
        const s = (0.18 + t * 0.45) * suppressFactor;
        p.sprite.scale.set(s, s, 1);
        (p.sprite.material as THREE.SpriteMaterial).opacity =
          Math.sin(t * Math.PI) * 0.46 * suppressFactor;
      }
    }
  }

  public dispose(): void {
    this.geometries.forEach((g) => g.dispose());
    this.materials.forEach((m) => m.dispose());
  }
}
