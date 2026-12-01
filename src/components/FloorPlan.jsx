import { useState } from "react";
import "./FloorPlan.css";

/*
=========================================================
أحجام الغرف المقترحة بالمتر
=========================================================
*/

const ROOM_SIZES = {
  living: {
    width: 4.5,
    height: 4,
  },

  majlis: {
    width: 4,
    height: 4,
  },

  kitchen: {
    width: 3,
    height: 3.5,
  },

  bedroom: {
    width: 3.5,
    height: 3.5,
  },

  masterBedroom: {
    width: 4.5,
    height: 4,
  },

  bathroom: {
    width: 2,
    height: 2,
  },

  dining: {
    width: 3.5,
    height: 3,
  },

  laundry: {
    width: 2.5,
    height: 2.5,
  },

  stairs: {
    width: 2.5,
    height: 4,
  },
};


/*
=========================================================
أسماء الغرف
=========================================================
*/

const ROOM_NAMES = {
  living: "الصالة",
  majlis: "المجلس",
  kitchen: "المطبخ",
  bedroom: "غرفة نوم",
  masterBedroom: "غرفة النوم الرئيسية",
  bathroom: "حمام",
  dining: "غرفة الطعام",
  laundry: "غرفة الغسيل",
};


/*
=========================================================
إنشاء غرفة
=========================================================
*/

function createRoom(type, index, floor) {
  let name = ROOM_NAMES[type];

  if (type === "bedroom") {
    name = `غرفة نوم ${index + 1}`;
  }

  if (type === "bathroom") {
    name = `حمام ${index + 1}`;
  }

  if (type === "living" && index > 0) {
    name = `الصالة ${index + 1}`;
  }

  if (type === "majlis" && index > 0) {
    name = `المجلس ${index + 1}`;
  }

  if (type === "kitchen" && index > 0) {
    name = `المطبخ ${index + 1}`;
  }

  if (type === "dining" && index > 0) {
    name = `غرفة الطعام ${index + 1}`;
  }

  if (type === "laundry" && index > 0) {
    name = `غرفة الغسيل ${index + 1}`;
  }

  if (type === "masterBedroom") {
    name = "غرفة النوم الرئيسية";
  }

  return {
    id: `${type}-${floor}-${index}`,

    name,

    type,

    size: ROOM_SIZES[type],

    floor,

    priority:
      type === "living"
        ? 1
        : type === "majlis"
        ? 2
        : type === "kitchen"
        ? 3
        : type === "dining"
        ? 4
        : type === "masterBedroom"
        ? 5
        : type === "bedroom"
        ? 6
        : type === "laundry"
        ? 7
        : 8,
  };
}


/*
=========================================================
التأكد من تداخل غرفتين
=========================================================
*/

function overlaps(a, b) {
  return !(
    a.x + a.width <= b.x ||
    b.x + b.width <= a.x ||
    a.y + a.height <= b.y ||
    b.y + b.height <= a.y
  );
}


/*
=========================================================
إضافة غرف بعدد معين
=========================================================
*/

function addRooms(
  rooms,
  type,
  count,
  floor
) {
  for (let i = 0; i < count; i++) {
    rooms.push(
      createRoom(
        type,
        i,
        floor
      )
    );
  }
}


/*
=========================================================
إنشاء غرف الدور الأرضي
=========================================================
*/

function createGroundFloorRooms(
  house,
  floor
) {
  const rooms = [];

  /*
  -------------------------------------------
  الصالات
  -------------------------------------------
  */

  addRooms(
    rooms,
    "living",
    Number(house.livingRooms) || 0,
    floor
  );


  /*
  -------------------------------------------
  المجالس
  -------------------------------------------
  */

  addRooms(
    rooms,
    "majlis",
    Number(house.majlis) || 0,
    floor
  );


  /*
  -------------------------------------------
  المطابخ
  -------------------------------------------
  */

  addRooms(
    rooms,
    "kitchen",
    Number(house.kitchens) || 0,
    floor
  );


  /*
  -------------------------------------------
  غرف الطعام
  -------------------------------------------
  */

  addRooms(
    rooms,
    "dining",
    Number(house.diningRooms) || 0,
    floor
  );


  /*
  -------------------------------------------
  غرف الغسيل
  -------------------------------------------
  */

  addRooms(
    rooms,
    "laundry",
    Number(house.laundryRooms) || 0,
    floor
  );


  /*
  -------------------------------------------
  إذا كان منزلًا من دور واحد
  نضع غرف النوم كلها هنا
  -------------------------------------------
  */

  const floors =
    Math.max(
      1,
      Number(house.floors) || 1
    );

  if (floors === 1) {

    /*
    غرفة رئيسية
    */

    if (house.masterBedroom) {
      rooms.push(
        createRoom(
          "masterBedroom",
          0,
          floor
        )
      );
    }


    /*
    باقي غرف النوم
    */

    const totalBedrooms =
      Number(house.bedrooms) || 0;

    const normalBedrooms =
      house.masterBedroom
        ? Math.max(
            0,
            totalBedrooms - 1
          )
        : totalBedrooms;

    addRooms(
      rooms,
      "bedroom",
      normalBedrooms,
      floor
    );

  }


  /*
  -------------------------------------------
  حمامات الدور الأرضي
  -------------------------------------------
  */

  const totalBathrooms =
    Number(house.bathrooms) || 0;

  if (totalBathrooms > 0) {

    rooms.push(
      createRoom(
        "bathroom",
        0,
        floor
      )
    );

  }

  return rooms;
}


/*
=========================================================
إنشاء غرف الأدوار العلوية
=========================================================
*/

function createUpperFloorRooms(
  house,
  floor
) {
  const rooms = [];

  const floors =
    Math.max(
      1,
      Number(house.floors) || 1
    );

  const upperFloors =
    Math.max(
      1,
      floors - 1
    );


  /*
  -------------------------------------------
  غرف النوم
  -------------------------------------------
  */

  const totalBedrooms =
    Number(house.bedrooms) || 0;


  /*
  الغرفة الرئيسية تعتبر واحدة
  من غرف النوم وليست غرفة إضافية
  */

  let remainingBedrooms =
    house.masterBedroom
      ? Math.max(
          0,
          totalBedrooms - 1
        )
      : totalBedrooms;


  /*
  توزيع غرف النوم بالتساوي
  -------------------------------------------
  */

  const baseBedrooms =
    Math.floor(
      remainingBedrooms /
        upperFloors
    );

  const extraBedrooms =
    remainingBedrooms %
    upperFloors;


  const floorPosition =
    floor - 1;


  const bedroomsOnThisFloor =
    baseBedrooms +
    (floorPosition <
    extraBedrooms
      ? 1
      : 0);


  /*
  -------------------------------------------
  غرفة النوم الرئيسية
  توضع في أول دور علوي
  -------------------------------------------
  */

  if (
    house.masterBedroom &&
    floor === 1
  ) {

    rooms.push(
      createRoom(
        "masterBedroom",
        0,
        floor
      )
    );

  }


  /*
  -------------------------------------------
  الغرف العادية
  -------------------------------------------
  */

  addRooms(
    rooms,
    "bedroom",
    bedroomsOnThisFloor,
    floor
  );


  /*
  -------------------------------------------
  الحمامات
  -------------------------------------------
  */

  const totalBathrooms =
    Number(house.bathrooms) || 0;


  /*
  حمام واحد افتراضي للأرضي
  والباقي للأدوار العلوية
  */

  const upperBathrooms =
    Math.max(
      0,
      totalBathrooms - 1
    );


  const baseBathrooms =
    Math.floor(
      upperBathrooms /
        upperFloors
    );

  const extraBathrooms =
    upperBathrooms %
    upperFloors;


  const bathroomsOnThisFloor =
    baseBathrooms +
    (floorPosition <
    extraBathrooms
      ? 1
      : 0);


  /*
  يبدأ الترقيم من 2
  لأن حمام رقم 1 في الأرضي
  */

  for (
    let i = 0;
    i < bathroomsOnThisFloor;
    i++
  ) {

    rooms.push(
      createRoom(
        "bathroom",
        i + 1,
        floor
      )
    );

  }


  return rooms;
}


/*
=========================================================
إنشاء جميع غرف الدور
=========================================================
*/

function createRoomsForFloor(
  house,
  floor
) {

  const floors =
    Math.max(
      1,
      Number(house.floors) || 1
    );


  /*
  الدور الأرضي
  */

  if (floor === 0) {

    return createGroundFloorRooms(
      house,
      floor
    );

  }


  /*
  الأدوار العلوية
  */

  if (floor > 0 && floor < floors) {

    return createUpperFloorRooms(
      house,
      floor
    );

  }


  return [];
}


/*
=========================================================
توليد المخطط
=========================================================
*/

function generateLayout(
  house,
  floor
) {

  const allRooms =
    createRoomsForFloor(
      house,
      floor
    );


  /*
  عرض الممر
  */

  const corridorWidth = 1.2;


  /*
  مساحة البناء المستخدمة
  */

  const usableWidth =
    Math.max(
      0,
      Number(house.width) -
        corridorWidth
    );


  const usableLength =
    Math.max(
      0,
      Number(house.length)
    );


  /*
  المسافة بين الغرف
  */

  const gap = 0.08;


  /*
  ترتيب الغرف حسب الأولوية
  ثم المساحة
  */

  const rooms =
    [...allRooms].sort(
      (a, b) => {

        if (
          a.priority !==
          b.priority
        ) {
          return (
            a.priority -
            b.priority
          );
        }

        const areaA =
          a.size.width *
          a.size.height;

        const areaB =
          b.size.width *
          b.size.height;

        return areaB - areaA;

      }
    );


  const layout = [];


  let currentX = 0;
  let currentY = 0;
  let rowHeight = 0;


  /*
  =======================================================
  وضع الغرف
  =======================================================
  */

  for (
    const room of rooms
  ) {

    const width =
      room.size.width;

    const height =
      room.size.height;


    /*
    الغرفة أكبر من عرض الأرض
    */

    if (
      width >
      usableWidth
    ) {

      layout.push({
        ...room,

        width,

        height,

        unavailable: true,
      });

      continue;

    }


    /*
    إذا انتهى عرض الصف
    ننتقل لسطر جديد
    */

    if (
      currentX +
        width >
      usableWidth
    ) {

      currentX = 0;

      currentY +=
        rowHeight +
        gap;

      rowHeight = 0;

    }


    /*
    إذا تجاوزنا طول الأرض
    */

    if (
      currentY +
        height >
      usableLength
    ) {

      layout.push({
        ...room,

        width,

        height,

        unavailable: true,
      });

      continue;

    }


    /*
    الموضع المقترح
    */

    const roomPosition = {

      ...room,

      x: currentX,

      y: currentY,

      width,

      height,

      unavailable: false,

    };


    /*
    فحص التصادم
    */

    const collision =
      layout.some(
        (existing) =>
          !existing.unavailable &&
          overlaps(
            roomPosition,
            existing
          )
      );


    /*
    إذا لا يوجد تصادم
    */

    if (!collision) {

      layout.push(
        roomPosition
      );

      currentX +=
        width +
        gap;

      rowHeight =
        Math.max(
          rowHeight,
          height
        );

    }

    /*
    يوجد تصادم
    */

    else {

      currentX = 0;

      currentY +=
        rowHeight +
        gap;

      rowHeight = height;


      /*
      محاولة وضع الغرفة
      في بداية الصف الجديد
      */

      if (
        currentY +
          height <=
        usableLength
      ) {

        layout.push({

          ...room,

          x: 0,

          y: currentY,

          width,

          height,

          unavailable: false,

        });

        currentX =
          width +
          gap;

      }

      /*
      لا توجد مساحة
      */

      else {

        layout.push({

          ...room,

          width,

          height,

          unavailable: true,

        });

      }

    }

  }


  /*
  =======================================================
  الدرج الداخلي
  =======================================================
  */

  let stairs = null;


  if (
    house.internalStairs &&
    Number(house.floors) > 1
  ) {

    const stairsWidth =
      ROOM_SIZES.stairs.width;

    const stairsHeight =
      ROOM_SIZES.stairs.height;


    const stairsX =
      Math.max(
        0,
        Number(house.width) -
          corridorWidth -
          stairsWidth -
          0.5
      );


    const stairsY =
      Math.max(
        0,
        Number(house.length) /
          2 -
          stairsHeight /
            2
      );


    stairs = {

      id: `stairs-${floor}`,

      type: "stairs",

      name: "الدرج الداخلي",

      x: stairsX,

      y: stairsY,

      width: stairsWidth,

      height: stairsHeight,

      floor,

      unavailable:
        stairsWidth >
          Number(house.width) ||
        stairsHeight >
          Number(house.length),

    };

  }


  return {

    rooms: layout,

    stairs,

    corridorWidth,

  };

}


/*
=========================================================
COMPONENT
=========================================================
*/

function FloorPlan({
  house,
}) {

  const [
    selectedFloor,
    setSelectedFloor,
  ] = useState(0);


  /*
  عدد الأدوار
  */

  const floorCount =
    Math.max(
      1,
      Number(house.floors) || 1
    );


  /*
  التأكد من أن الدور المختار
  موجود
  */

  const currentFloor =
    Math.min(
      selectedFloor,
      floorCount - 1
    );


  /*
  حجم المخطط على الشاشة
  */

  const MAX_WIDTH = 430;
  const MAX_HEIGHT = 420;


  const width =
    Math.max(
      Number(house.width) || 1,
      1
    );

  const length =
    Math.max(
      Number(house.length) || 1,
      1
    );


  const scale =
    Math.min(
      MAX_WIDTH / width,
      MAX_HEIGHT / length,
      45
    );


  const planWidth =
    width * scale;

  const planHeight =
    length * scale;


  /*
  الحصول على بيانات المخطط
  */

  const {
    rooms,
    stairs,
    corridorWidth,
  } =
    generateLayout(
      house,
      currentFloor
    );


  /*
  الغرف غير المتاحة
  */

  const unavailableRooms =
    rooms.filter(
      (room) =>
        room.unavailable
    );


  /*
  الغرف المتاحة
  */

  const availableRooms =
    rooms.filter(
      (room) =>
        !room.unavailable
    );


  /*
  اسم الدور
  */

  const floorName =
    currentFloor === 0
      ? "الدور الأرضي"
      : `الدور ${currentFloor}`;


  /*
  هل الدور الأرضي؟
  */

  const isGroundFloor =
    currentFloor === 0;


  /*
  إجمالي الغرف المطلوبة
  */

  const totalRooms =
    (Number(house.bedrooms) || 0) +
    (Number(house.bathrooms) || 0) +
    (Number(house.livingRooms) || 0) +
    (Number(house.majlis) || 0) +
    (Number(house.kitchens) || 0) +
    (Number(house.diningRooms) || 0) +
    (Number(house.laundryRooms) || 0);


  return (

    <div className="floor-plan-wrapper">


      {/* =========================================
          HEADER
      ========================================== */}

      <div className="floor-plan-header">

        <div>

          <span>
            2D FLOOR PLAN
          </span>

          <h3>
            {floorName}
          </h3>

        </div>


        {/* =======================================
            FLOOR TABS
        ======================================== */}

        <div className="floor-tabs">

          {Array.from(
            {
              length:
                floorCount,
            },
            (_, index) => (

              <button
                key={index}
                type="button"
                className={
                  currentFloor ===
                  index
                    ? "floor-tab active"
                    : "floor-tab"
                }
                onClick={() =>
                  setSelectedFloor(
                    index
                  )
                }
              >

                {index === 0
                  ? "الأرضي"
                  : `الدور ${index}`}

              </button>

            )
          )}

        </div>


        {/* =======================================
            SIZE
        ======================================== */}

        <div className="plan-size">

          {width} × {length} م

        </div>

      </div>


      {/* =========================================
          PLAN AREA
      ========================================== */}

      <div className="floor-plan-area">

        <div
          className="floor-plan"
          style={{
            width:
              `${planWidth}px`,

            height:
              `${planHeight}px`,
          }}
        >


          {/* =====================================
              CORRIDOR
          ====================================== */}

          <div
            className="corridor"
            style={{
              width:
                `${corridorWidth * scale}px`,
            }}
          >

            <span>
              ممر
            </span>

          </div>


          {/* =====================================
              ENTRANCE
          ====================================== */}

          {isGroundFloor && (

            <div className="main-entrance">

              <span>
                مدخل
              </span>

            </div>

          )}


          {/* =====================================
              ROOMS
          ====================================== */}

          {rooms.map(
            (room) => {

              if (
                room.unavailable
              ) {
                return null;
              }


              /*
              حجم الباب
              */

              const doorSize =
                Math.min(
                  0.9,
                  room.height *
                    0.35
                );


              return (

                <div
                  key={room.id}
                  className={`room ${room.type}`}
                  style={{

                    left:
                      `${room.x * scale}px`,

                    top:
                      `${room.y * scale}px`,

                    width:
                      `${room.width * scale}px`,

                    height:
                      `${room.height * scale}px`,
                  }}
                >


                  {/* WINDOW */}

                  <div className="window" />


                  {/* DOOR */}

                  <div
                    className="door"
                    style={{
                      height:
                        `${doorSize * scale}px`,
                    }}
                  />


                  {/* CONTENT */}

                  <div className="room-content">


                    <span className="room-icon">

                      {room.type ===
                        "bedroom" &&
                        "🛏"}

                      {room.type ===
                        "masterBedroom" &&
                        "🛏"}

                      {room.type ===
                        "bathroom" &&
                        "🚿"}

                      {room.type ===
                        "living" &&
                        "🛋"}

                      {room.type ===
                        "majlis" &&
                        "☕"}

                      {room.type ===
                        "kitchen" &&
                        "🍳"}

                      {room.type ===
                        "dining" &&
                        "🍽"}

                      {room.type ===
                        "laundry" &&
                        "🧺"}

                    </span>


                    <strong>
                      {room.name}
                    </strong>


                    <small>

                      {room.width.toFixed(
                        1
                      )}

                      {" × "}

                      {room.height.toFixed(
                        1
                      )}

                      {" م"}

                    </small>

                  </div>

                </div>

              );

            }
          )}


          {/* =====================================
              STAIRS
          ====================================== */}

          {stairs &&
            !stairs.unavailable && (

              <div
                className="stairs"
                style={{

                  width:
                    `${stairs.width * scale}px`,

                  height:
                    `${stairs.height * scale}px`,

                  left:
                    `${stairs.x * scale}px`,

                  top:
                    `${stairs.y * scale}px`,
                }}
              >

                <span>
                  درج
                </span>

                <div className="stairs-lines">

                  {Array.from(
                    {
                      length: 8,
                    },
                    (_, index) => (

                      <i
                        key={index}
                      />

                    )
                  )}

                </div>

              </div>

            )}


          {/* =====================================
              BORDER
          ====================================== */}

          <div className="plan-border" />


          {/* =====================================
              NORTH
          ====================================== */}

          <div className="north">

            <strong>
              N
            </strong>

            <span>
              ↑
            </span>

          </div>


          {/* =====================================
              WIDTH DIMENSION
          ====================================== */}

          <div className="dimension dimension-width">

            <i />

            <span>
              {width} م
            </span>

            <i />

          </div>


          {/* =====================================
              HEIGHT DIMENSION
          ====================================== */}

          <div className="dimension dimension-height">

            <i />

            <span>
              {length} م
            </span>

            <i />

          </div>


        </div>

      </div>


      {/* =========================================
          WARNING
      ========================================== */}

      {unavailableRooms.length >
        0 && (

        <div className="plan-warning">

          ⚠️ المساحة الحالية لا تكفي
          لاستيعاب جميع الغرف بالمقاسات
          المقترحة في هذا الدور.

        </div>

      )}


      {/* =========================================
          FOOTER
      ========================================== */}

      <div className="plan-footer">


        <div>

          <span>
            المساحة
          </span>

          <strong>
            {(width * length).toFixed(
              0
            )}{" "}
            م²
          </strong>

        </div>


        <div>

          <span>
            الأدوار
          </span>

          <strong>
            {floorCount}
          </strong>

        </div>


        <div>

          <span>
            الغرف المطلوبة
          </span>

          <strong>
            {totalRooms}
          </strong>

        </div>


        <div>

          <span>
            غرف هذا الدور
          </span>

          <strong>
            {availableRooms.length}
          </strong>

        </div>

      </div>

    </div>

  );

}


/*
=========================================================
EXPORT
مهم جدًا لأن House3D يحتاج generateLayout
=========================================================
*/

export {
  generateLayout,
  ROOM_SIZES,
};

export default FloorPlan;