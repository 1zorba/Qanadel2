import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import {
  generateLayout,
  ROOM_SIZES,
} from "./FloorPlan";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import "./House3D.css";

/*
=========================================================
إعدادات عامة
=========================================================
*/

const WALL_HEIGHT = 3.2;
const WALL_THICKNESS = 0.18;
const FLOOR_HEIGHT = 3.6;

const DOOR_WIDTH = 0.95;
const DOOR_HEIGHT = 2.2;

const WINDOW_WIDTH = 1.55;
const WINDOW_HEIGHT = 1.25;
const WINDOW_BOTTOM = 1.0;

const COLORS = {
  wall: 0xe8e0d4,
  innerWall: 0xf0ebe4,
  floor: 0xc8b9a6,

  living: 0xd7c3aa,
  majlis: 0xbca88e,
  kitchen: 0xaebeb8,
  bedroom: 0xc9b8a8,
  masterBedroom: 0xb89a7a,
  bathroom: 0xaeb9bd,
  dining: 0xc8b79d,
  laundry: 0xb7c0bd,

  door: 0x6b4934,
  doorFrame: 0x3f2c20,

  window: 0x8fb8c9,
  windowFrame: 0x4f5556,

  furniture: 0x72543d,
  furnitureLight: 0xb89a78,

  stairs: 0x8a7058,
  stairsRail: 0x494949,

  roof: 0x765943,
  roofDark: 0x513e30,

  ground: 0xb5b09f,
  parking: 0x777777,

  garden: 0x82916e,
  tree: 0x47634b,
};

/*
=========================================================
COMPONENT
=========================================================
*/

function House3D({ house }) {
  const mountRef = useRef(null);

  const sceneRef = useRef(null);
  const cameraRef = useRef(null);
  const rendererRef = useRef(null);
  const controlsRef = useRef(null);

  const [viewMode, setViewMode] =
    useState("house");

  const [selectedFloor, setSelectedFloor] =
    useState(0);

  const [ready, setReady] =
    useState(false);

  /*
  =======================================================
  عدد الأدوار
  =======================================================
  */

  const floorCount = Math.max(
    1,
    Number(house.floors) || 1
  );

  /*
  =======================================================
  إنشاء المشهد الأساسي
  =======================================================
  */

  useEffect(() => {
    if (!mountRef.current) {
      return;
    }

    const scene =
      new THREE.Scene();

    scene.background =
      new THREE.Color(
        0xf1eee9
      );

    const camera =
      new THREE.PerspectiveCamera(
        45,
        1,
        0.1,
        1000
      );

    camera.position.set(
      18,
      15,
      20
    );

    const renderer =
      new THREE.WebGLRenderer({
        antialias: true,
      });

    renderer.setPixelRatio(
      Math.min(
        window.devicePixelRatio,
        2
      )
    );

    renderer.setSize(
      mountRef.current.clientWidth,
      mountRef.current.clientHeight
    );

    renderer.shadowMap.enabled = true;

    renderer.shadowMap.type =
      THREE.PCFSoftShadowMap;

    renderer.outputColorSpace =
      THREE.SRGBColorSpace;

    mountRef.current.appendChild(
      renderer.domElement
    );

    /*
    =====================================================
    Controls
    =====================================================
    */

    const controls =
      new OrbitControls(
        camera,
        renderer.domElement
      );

    controls.enableDamping = true;
    controls.dampingFactor = 0.06;

    controls.minDistance = 5;
    controls.maxDistance = 100;

    controls.maxPolarAngle =
      Math.PI * 0.48;

    /*
    =====================================================
    الإضاءة
    =====================================================
    */

    const ambient =
      new THREE.HemisphereLight(
        0xffffff,
        0x777777,
        2.2
      );

    scene.add(ambient);

    const directional =
      new THREE.DirectionalLight(
        0xffffff,
        3
      );

    directional.position.set(
      20,
      35,
      15
    );

    directional.castShadow = true;

    directional.shadow.mapSize.width =
      2048;

    directional.shadow.mapSize.height =
      2048;

    directional.shadow.camera.left =
      -50;

    directional.shadow.camera.right =
      50;

    directional.shadow.camera.top =
      50;

    directional.shadow.camera.bottom =
      -50;

    scene.add(directional);

    /*
    إضاءة أمامية إضافية
    */

    const frontLight =
      new THREE.DirectionalLight(
        0xffffff,
        1.1
      );

    frontLight.position.set(
      -15,
      12,
      30
    );

    scene.add(frontLight);

    /*
    =====================================================
    الأرض
    =====================================================
    */

    const groundGeometry =
      new THREE.PlaneGeometry(
        140,
        140
      );

    const groundMaterial =
      new THREE.MeshStandardMaterial({
        color: COLORS.ground,
        roughness: 0.9,
      });

    const ground =
      new THREE.Mesh(
        groundGeometry,
        groundMaterial
      );

    ground.rotation.x =
      -Math.PI / 2;

    ground.position.y =
      -0.05;

    ground.receiveShadow = true;

    scene.add(ground);

    /*
    =====================================================
    حفظ المراجع
    =====================================================
    */

    sceneRef.current = scene;
    cameraRef.current = camera;
    rendererRef.current = renderer;
    controlsRef.current = controls;

    /*
    =====================================================
    Animation
    =====================================================
    */

    let animationFrame;

    const animate = () => {
      animationFrame =
        requestAnimationFrame(
          animate
        );

      controls.update();

      renderer.render(
        scene,
        camera
      );
    };

    animate();

    /*
    =====================================================
    Resize
    =====================================================
    */

    const handleResize = () => {
      if (!mountRef.current) {
        return;
      }

      const width =
        mountRef.current.clientWidth;

      const height =
        mountRef.current.clientHeight;

      if (!height) {
        return;
      }

      camera.aspect =
        width / height;

      camera.updateProjectionMatrix();

      renderer.setSize(
        width,
        height
      );
    };

    window.addEventListener(
      "resize",
      handleResize
    );

    handleResize();

    setReady(true);

    /*
    =====================================================
    Cleanup
    =====================================================
    */

    return () => {
      cancelAnimationFrame(
        animationFrame
      );

      window.removeEventListener(
        "resize",
        handleResize
      );

      controls.dispose();

      disposeObject(scene);

      renderer.dispose();

      if (
        mountRef.current &&
        renderer.domElement &&
        renderer.domElement.parentNode ===
          mountRef.current
      ) {
        mountRef.current.removeChild(
          renderer.domElement
        );
      }

      sceneRef.current = null;
      cameraRef.current = null;
      rendererRef.current = null;
      controlsRef.current = null;
    };
  }, []);

  /*
  =======================================================
  إعادة بناء المنزل
  =======================================================
  */

  useEffect(() => {
    if (
      !sceneRef.current ||
      !ready
    ) {
      return;
    }

    buildHouse();
  }, [
    house,
    viewMode,
    selectedFloor,
    ready,
  ]);

  /*
  =======================================================
  بناء المنزل
  =======================================================
  */

  function buildHouse() {
    const scene =
      sceneRef.current;

    if (!scene) {
      return;
    }

    /*
    إزالة المنزل القديم بالكامل
    */

    const oldHouse =
      scene.getObjectByName(
        "HOUSE_ROOT"
      );

    if (oldHouse) {
      scene.remove(oldHouse);
      disposeObject(oldHouse);
    }

    /*
    مجموعة المنزل الجديدة
    */

    const houseGroup =
      new THREE.Group();

    houseGroup.name =
      "HOUSE_ROOT";

    houseGroup.userData.houseElement =
      true;

    scene.add(
      houseGroup
    );

    /*
    أبعاد الأرض
    */

    const width =
      Number(house.width) || 10;

    const length =
      Number(house.length) || 10;

    const centerX =
      width / 2;

    const centerZ =
      length / 2;

    /*
    ================================================
    القاعدة
    ================================================
    */

    buildFoundation(
      houseGroup,
      width,
      length
    );

    /*
    ================================================
    المنزل كامل
    ================================================
    */

    if (
      viewMode === "house"
    ) {
      for (
        let floor = 0;
        floor < floorCount;
        floor++
      ) {
        buildFloor(
          houseGroup,
          house,
          floor
        );
      }

      buildRoof(
        houseGroup,
        house
      );

      if (house.garden) {
        buildGarden(
          houseGroup,
          house
        );
      }

      if (
        Number(house.parking) > 0
      ) {
        buildParking(
          houseGroup,
          house
        );
      }
    }

    /*
    ================================================
    عرض طابق واحد
    ================================================
    */

    else {
      buildFloor(
        houseGroup,
        house,
        selectedFloor
      );
    }

    /*
    ================================================
    الكاميرا
    ================================================
    */

    focusCamera(
      house
    );
  }

  /*
  =======================================================
  القاعدة
  =======================================================
  */

  function buildFoundation(
    parent,
    width,
    length
  ) {
    const geometry =
      new THREE.BoxGeometry(
        width + 0.45,
        0.3,
        length + 0.45
      );

    const material =
      new THREE.MeshStandardMaterial({
        color: 0xaaa59a,
        roughness: 0.9,
      });

    const foundation =
      new THREE.Mesh(
        geometry,
        material
      );

    foundation.position.set(
      width / 2,
      -0.15,
      length / 2
    );

    foundation.castShadow = true;
    foundation.receiveShadow = true;

    markHouseElement(
      foundation
    );

    parent.add(
      foundation
    );
  }

  /*
  =======================================================
  بناء الدور
  =======================================================
  */

  function buildFloor(
    parent,
    house,
    floorIndex
  ) {
    const layout =
      generateLayout(
        house,
        floorIndex
      );

    /*
    بعض نسخ FloorPlan قد تعيد:
    { rooms, stairs }

    وبعضها قد تعيد مصفوفة غرف.
    */

    let rooms = [];
    let stairs = null;

    if (
      Array.isArray(layout)
    ) {
      rooms = layout;
    } else {
      rooms =
        layout?.rooms || [];

      stairs =
        layout?.stairs || null;
    }

    /*
    ================================================
    مجموعة الدور
    ================================================
    */

    const floorGroup =
      new THREE.Group();

    floorGroup.name =
      `FLOOR_${floorIndex}`;

    floorGroup.userData.houseElement =
      true;

    floorGroup.userData.floor =
      floorIndex;

    parent.add(
      floorGroup
    );

    const floorY =
      floorIndex *
      FLOOR_HEIGHT;

    /*
    ================================================
    بلاطة الدور
    ================================================
    */

    buildFloorSlab(
      floorGroup,
      house,
      floorY
    );

    /*
    ================================================
    الغرف
    ================================================
    */

    const validRooms =
      rooms.filter(
        room =>
          room &&
          !room.unavailable
      );

    /*
    الجدران المشتركة سيتم بناؤها
    مرة واحدة فقط.
    */

    const processedEdges =
      new Set();

    validRooms.forEach(
      (room) => {
        buildRoom(
          floorGroup,
          room,
          floorY,
          validRooms,
          processedEdges
        );
      }
    );

    /*
    ================================================
    الدرج
    ================================================
    */

    if (
      house.internalStairs &&
      floorCount > 1
    ) {
      if (
        stairs &&
        !stairs.unavailable
      ) {
        buildStairs(
          floorGroup,
          stairs,
          floorY
        );
      } else {
        const stairRoom =
          validRooms.find(
            room =>
              room.type ===
              "stairs"
          );

        if (stairRoom) {
          buildStairs(
            floorGroup,
            stairRoom,
            floorY
          );
        }
      }
    }

    /*
    ================================================
    تسمية الطابق
    ================================================
    */

    if (
      viewMode === "floor"
    ) {
      buildFloorLabel(
        floorGroup,
        house,
        floorIndex
      );
    }
  }

  /*
  =======================================================
  بلاطة الدور
  =======================================================
  */

  function buildFloorSlab(
    parent,
    house,
    floorY
  ) {
    const width =
      Number(house.width) || 10;

    const length =
      Number(house.length) || 10;

    const geometry =
      new THREE.BoxGeometry(
        width,
        0.22,
        length
      );

    const material =
      new THREE.MeshStandardMaterial({
        color:
          floorY === 0
            ? 0xc4b6a4
            : 0xb7ab9b,
        roughness: 0.85,
      });

    const slab =
      new THREE.Mesh(
        geometry,
        material
      );

    slab.position.set(
      width / 2,
      floorY,
      length / 2
    );

    slab.receiveShadow = true;
    slab.castShadow = true;

    markHouseElement(
      slab
    );

    parent.add(
      slab
    );
  }

  /*
  =======================================================
  الغرفة
  =======================================================
  */

  function buildRoom(
    parent,
    room,
    floorY,
    rooms,
    processedEdges
  ) {
    const x =
      Number(room.x) || 0;

    /*
    FloorPlan الحالي يستخدم room.y
    */

    const z =
      Number(room.y) || 0;

    const width =
      Number(room.width) || 3;

    const depth =
      Number(room.height) || 3;

    /*
    ================================================
    أرضية الغرفة
    ================================================
    */

    const floorGeometry =
      new THREE.BoxGeometry(
        Math.max(
          0.1,
          width - 0.06
        ),
        0.08,
        Math.max(
          0.1,
          depth - 0.06
        )
      );

    const floorMaterial =
      new THREE.MeshStandardMaterial({
        color:
          getRoomColor(
            room.type
          ),
        roughness: 0.72,
      });

    const floor =
      new THREE.Mesh(
        floorGeometry,
        floorMaterial
      );

    floor.position.set(
      x + width / 2,
      floorY + 0.16,
      z + depth / 2
    );

    floor.receiveShadow = true;

    markHouseElement(
      floor
    );

    parent.add(
      floor
    );

    /*
    ================================================
    الجدران
    ================================================
    */

    buildRoomWalls(
      parent,
      room,
      floorY,
      rooms,
      processedEdges
    );

    /*
    ================================================
    الأثاث
    ================================================
    */

    buildFurniture(
      parent,
      room,
      floorY
    );
  }

  /*
  =======================================================
  بناء جدران الغرفة بدون تكرار
  =======================================================
  */

  function buildRoomWalls(
    parent,
    room,
    floorY,
    rooms,
    processedEdges
  ) {
    const x =
      Number(room.x) || 0;

    const z =
      Number(room.y) || 0;

    const width =
      Number(room.width) || 3;

    const depth =
      Number(room.height) || 3;

    const edges = [
      {
        side: "top",
        a: { x, z },
        b: {
          x: x + width,
          z,
        },
      },

      {
        side: "right",
        a: {
          x: x + width,
          z,
        },
        b: {
          x: x + width,
          z: z + depth,
        },
      },

      {
        side: "bottom",
        a: {
          x: x + width,
          z: z + depth,
        },
        b: {
          x,
          z: z + depth,
        },
      },

      {
        side: "left",
        a: {
          x,
          z: z + depth,
        },
        b: {
          x,
          z,
        },
      },
    ];

    edges.forEach(
      edge => {
        const key =
          makeEdgeKey(
            edge.a,
            edge.b
          );

        if (
          processedEdges.has(
            key
          )
        ) {
          return;
        }

        processedEdges.add(
          key
        );

        /*
        هل هناك غرفة أخرى
        على هذا الجدار؟
        */

        const shared =
          isSharedEdge(
            room,
            edge,
            rooms
          );

        /*
        إذا كان الجدار مشتركًا:
        ننشئه مرة واحدة فقط.
        */

        const opening =
          getRoomOpening(
            room,
            edge,
            shared
          );

        buildWallWithOpening(
          parent,
          edge,
          floorY,
          opening,
          shared
        );
      }
    );
  }

  /*
  =======================================================
  اكتشاف الجدار المشترك
  =======================================================
  */

  function isSharedEdge(
    room,
    edge,
    rooms
  ) {
    return rooms.some(
      other => {
        if (
          other === room
        ) {
          return false;
        }

        const otherEdges =
          getRoomEdges(
            other
          );

        return otherEdges.some(
          otherEdge =>
            edgesOverlap(
              edge.a,
              edge.b,
              otherEdge.a,
              otherEdge.b
            )
        );
      }
    );
  }

  /*
  =======================================================
  حواف الغرفة
  =======================================================
  */

  function getRoomEdges(
    room
  ) {
    const x =
      Number(room.x) || 0;

    const z =
      Number(room.y) || 0;

    const width =
      Number(room.width) || 3;

    const depth =
      Number(room.height) || 3;

    return [
      {
        side: "top",
        a: { x, z },
        b: {
          x: x + width,
          z,
        },
      },

      {
        side: "right",
        a: {
          x: x + width,
          z,
        },
        b: {
          x: x + width,
          z: z + depth,
        },
      },

      {
        side: "bottom",
        a: {
          x: x + width,
          z: z + depth,
        },
        b: {
          x,
          z: z + depth,
        },
      },

      {
        side: "left",
        a: {
          x,
          z: z + depth,
        },
        b: {
          x,
          z,
        },
      },
    ];
  }

  /*
  =======================================================
  هل الحافتان متداخلتان؟
  =======================================================
  */

  function edgesOverlap(
    a1,
    a2,
    b1,
    b2
  ) {
    const tolerance =
      0.15;

    /*
    حواف أفقية
    */

    if (
      Math.abs(
        a1.z - b1.z
      ) < tolerance &&
      Math.abs(
        a2.z - b2.z
      ) < tolerance
    ) {
      const aMin =
        Math.min(
          a1.x,
          a2.x
        );

      const aMax =
        Math.max(
          a1.x,
          a2.x
        );

      const bMin =
        Math.min(
          b1.x,
          b2.x
        );

      const bMax =
        Math.max(
          b1.x,
          b2.x
        );

      return (
        Math.min(
          aMax,
          bMax
        ) -
          Math.max(
            aMin,
            bMin
          ) >
        0.15
      );
    }

    /*
    حواف رأسية
    */

    if (
      Math.abs(
        a1.x - b1.x
      ) < tolerance &&
      Math.abs(
        a2.x - b2.x
      ) < tolerance
    ) {
      const aMin =
        Math.min(
          a1.z,
          a2.z
        );

      const aMax =
        Math.max(
          a1.z,
          a2.z
        );

      const bMin =
        Math.min(
          b1.z,
          b2.z
        );

      const bMax =
        Math.max(
          b1.z,
          b2.z
        );

      return (
        Math.min(
          aMax,
          bMax
        ) -
          Math.max(
            aMin,
            bMin
          ) >
        0.15
      );
    }

    return false;
  }

  /*
  =======================================================
  مفتاح الحافة
  =======================================================
  */

  function makeEdgeKey(
    a,
    b
  ) {
    const p1 =
      `${a.x.toFixed(
        2
      )},${a.z.toFixed(
        2
      )}`;

    const p2 =
      `${b.x.toFixed(
        2
      )},${b.z.toFixed(
        2
      )}`;

    return p1 < p2
      ? `${p1}|${p2}`
      : `${p2}|${p1}`;
  }

  /*
  =======================================================
  تحديد الباب
  =======================================================
  */

  function getRoomOpening(
    room,
    edge,
    shared
  ) {
    /*
    الجدران المشتركة:
    لا نضع عليها بابًا تلقائيًا.
    */

    if (shared) {
      return null;
    }

    const length =
      edgeLength(
        edge
      );

    if (
      length <
      DOOR_WIDTH + 0.5
    ) {
      return null;
    }

    /*
    باب رئيسي للصالة أو المجلس
    */

    if (
      room.type ===
        "living" ||
      room.type ===
        "majlis"
    ) {
      if (
        edge.side ===
        "bottom"
      ) {
        return {
          type: "door",
          position:
            edgeMiddle(
              edge
            ),
          width:
            DOOR_WIDTH,
          height:
            DOOR_HEIGHT,
        };
      }
    }

    /*
    باب للغرف
    */

    const doorRooms = [
      "bedroom",
      "masterBedroom",
      "bathroom",
      "kitchen",
      "dining",
      "laundry",
    ];

    if (
      doorRooms.includes(
        room.type
      )
    ) {
      if (
        edge.side ===
          "top" ||
        edge.side ===
          "bottom"
      ) {
        return {
          type: "door",
          position:
            edgeMiddle(
              edge
            ),
          width:
            DOOR_WIDTH,
          height:
            DOOR_HEIGHT,
        };
      }
    }

    return null;
  }

  /*
  =======================================================
  طول الحافة
  =======================================================
  */

  function edgeLength(
    edge
  ) {
    return Math.sqrt(
      Math.pow(
        edge.b.x -
          edge.a.x,
        2
      ) +
        Math.pow(
          edge.b.z -
            edge.a.z,
          2
        )
    );
  }

  /*
  =======================================================
  منتصف الحافة
  =======================================================
  */

  function edgeMiddle(
    edge
  ) {
    return {
      x:
        (edge.a.x +
          edge.b.x) /
        2,

      z:
        (edge.a.z +
          edge.b.z) /
        2,
    };
  }

  /*
  =======================================================
  جدار مع فتحة باب
  =======================================================
  */

  function buildWallWithOpening(
    parent,
    edge,
    floorY,
    opening,
    shared
  ) {
    const horizontal =
      Math.abs(
        edge.a.z -
          edge.b.z
      ) < 0.01;

    const start =
      horizontal
        ? Math.min(
            edge.a.x,
            edge.b.x
          )
        : Math.min(
            edge.a.z,
            edge.b.z
          );

    const end =
      horizontal
        ? Math.max(
            edge.a.x,
            edge.b.x
          )
        : Math.max(
            edge.a.z,
            edge.b.z
          );

    const fullLength =
      end - start;

    /*
    ================================================
    لا يوجد باب
    ================================================
    */

    if (!opening) {
      createWallSegment(
        parent,
        edge,
        floorY,
        start,
        end
      );

      /*
      نافذة على الجدار الخارجي
      */

      if (!shared) {
        addWindowToEdge(
          parent,
          edge,
          floorY
        );
      }

      return;
    }

    /*
    ================================================
    فتحة الباب
    ================================================
    */

    const doorWidth =
      Math.min(
        opening.width,
        fullLength - 0.2
      );

    const center =
      horizontal
        ? opening.position.x
        : opening.position.z;

    const openingStart =
      center -
      doorWidth / 2;

    const openingEnd =
      center +
      doorWidth / 2;

    /*
    الجزء الأول
    */

    if (
      openingStart >
      start + 0.05
    ) {
      createWallSegment(
        parent,
        edge,
        floorY,
        start,
        openingStart
      );
    }

    /*
    الجزء الثاني
    */

    if (
      end >
      openingEnd + 0.05
    ) {
      createWallSegment(
        parent,
        edge,
        floorY,
        openingEnd,
        end
      );
    }

    /*
    فوق الباب
    */

    const headerHeight =
      WALL_HEIGHT -
      DOOR_HEIGHT;

    if (
      headerHeight >
      0.05
    ) {
      const geometry =
        horizontal
          ? new THREE.BoxGeometry(
              doorWidth,
              headerHeight,
              WALL_THICKNESS
            )
          : new THREE.BoxGeometry(
              WALL_THICKNESS,
              headerHeight,
              doorWidth
            );

      const material =
        new THREE.MeshStandardMaterial({
          color:
            shared
              ? COLORS.innerWall
              : COLORS.wall,
          roughness: 0.82,
        });

      const header =
        new THREE.Mesh(
          geometry,
          material
        );

      header.position.set(
        horizontal
          ? center
          : (edge.a.x +
              edge.b.x) /
            2,

        floorY +
          DOOR_HEIGHT +
          headerHeight / 2,

        horizontal
          ? (edge.a.z +
              edge.b.z) /
            2
          : center
      );

      header.castShadow = true;

      markHouseElement(
        header
      );

      parent.add(
        header
      );
    }

    /*
    إطار الباب
    */

    addDoorFrame(
      parent,
      edge,
      floorY,
      opening
    );
  }

  /*
  =======================================================
  إنشاء قطعة جدار
  =======================================================
  */

  function createWallSegment(
    parent,
    edge,
    floorY,
    start,
    end
  ) {
    const horizontal =
      Math.abs(
        edge.a.z -
          edge.b.z
      ) < 0.01;

    const length =
      end - start;

    if (
      length <= 0.05
    ) {
      return;
    }

    const geometry =
      horizontal
        ? new THREE.BoxGeometry(
            length,
            WALL_HEIGHT,
            WALL_THICKNESS
          )
        : new THREE.BoxGeometry(
            WALL_THICKNESS,
            WALL_HEIGHT,
            length
          );

    const material =
      new THREE.MeshStandardMaterial({
        color:
          COLORS.innerWall,
        roughness: 0.82,
      });

    const wall =
      new THREE.Mesh(
        geometry,
        material
      );

    const mid =
      (start + end) / 2;

    wall.position.set(
      horizontal
        ? mid
        : edge.a.x,

      floorY +
        WALL_HEIGHT / 2,

      horizontal
        ? edge.a.z
        : mid
    );

    wall.castShadow = true;
    wall.receiveShadow = true;

    markHouseElement(
      wall
    );

    parent.add(
      wall
    );
  }

  /*
  =======================================================
  إطار الباب
  =======================================================
  */

  function addDoorFrame(
    parent,
    edge,
    floorY,
    opening
  ) {
    const horizontal =
      Math.abs(
        edge.a.z -
          edge.b.z
      ) < 0.01;

    const center =
      horizontal
        ? opening.position.x
        : opening.position.z;

    const width =
      opening.width;

    const frameMaterial =
      new THREE.MeshStandardMaterial({
        color:
          COLORS.doorFrame,
        roughness: 0.55,
      });

    /*
    الجوانب
    */

    const side1 =
      horizontal
        ? new THREE.BoxGeometry(
            0.10,
            DOOR_HEIGHT,
            0.10
          )
        : new THREE.BoxGeometry(
            0.10,
            DOOR_HEIGHT,
            0.10
          );

    const side2 =
      side1.clone();

    const left =
      new THREE.Mesh(
        side1,
        frameMaterial
      );

    const right =
      new THREE.Mesh(
        side2,
        frameMaterial
      );

    if (horizontal) {
      left.position.set(
        center -
          width / 2,
        floorY +
          DOOR_HEIGHT / 2,
        edge.a.z
      );

      right.position.set(
        center +
          width / 2,
        floorY +
          DOOR_HEIGHT / 2,
        edge.a.z
      );
    } else {
      left.position.set(
        edge.a.x,
        floorY +
          DOOR_HEIGHT / 2,
        center -
          width / 2
      );

      right.position.set(
        edge.a.x,
        floorY +
          DOOR_HEIGHT / 2,
        center +
          width / 2
      );
    }

    left.castShadow = true;
    right.castShadow = true;

    markHouseElement(left);
    markHouseElement(right);

    parent.add(
      left,
      right
    );

    /*
    العارضة العلوية
    */

    const top =
      horizontal
        ? new THREE.BoxGeometry(
            width + 0.2,
            0.10,
            0.10
          )
        : new THREE.BoxGeometry(
            0.10,
            0.10,
            width + 0.2
          );

    const topMesh =
      new THREE.Mesh(
        top,
        frameMaterial
      );

    topMesh.position.set(
      horizontal
        ? center
        : edge.a.x,

      floorY +
        DOOR_HEIGHT,

      horizontal
        ? edge.a.z
        : center
    );

    markHouseElement(
      topMesh
    );

    parent.add(
      topMesh
    );
  }

  /*
  =======================================================
  نافذة حقيقية على الجدار
  =======================================================
  */

  function addWindowToEdge(
    parent,
    edge,
    floorY
  ) {
    const length =
      edgeLength(
        edge
      );

    if (
      length <
      WINDOW_WIDTH + 0.6
    ) {
      return;
    }

    /*
    لا نضع نافذة على الحمام
    أو الدرج هنا لأن الدالة
    لا تعرف الغرفة مباشرة.
    */

    const center =
      edgeMiddle(
        edge
      );

    const horizontal =
      Math.abs(
        edge.a.z -
          edge.b.z
      ) < 0.01;

    const glassMaterial =
      new THREE.MeshStandardMaterial({
        color:
          COLORS.window,
        transparent: true,
        opacity: 0.72,
        roughness: 0.18,
        metalness: 0.15,
      });

    const frameMaterial =
      new THREE.MeshStandardMaterial({
        color:
          COLORS.windowFrame,
        roughness: 0.35,
        metalness: 0.55,
      });

    /*
    الزجاج
    */

    const glassGeometry =
      horizontal
        ? new THREE.BoxGeometry(
            WINDOW_WIDTH,
            WINDOW_HEIGHT,
            0.055
          )
        : new THREE.BoxGeometry(
            0.055,
            WINDOW_HEIGHT,
            WINDOW_WIDTH
          );

    const glass =
      new THREE.Mesh(
        glassGeometry,
        glassMaterial
      );

    glass.position.set(
      horizontal
        ? center.x
        : edge.a.x,

      floorY +
        WINDOW_BOTTOM +
        WINDOW_HEIGHT / 2,

      horizontal
        ? edge.a.z
        : center.z
    );

    markHouseElement(
      glass
    );

    parent.add(
      glass
    );

    /*
    الإطار العلوي والسفلي
    */

    const frameHorizontalGeometry =
      horizontal
        ? new THREE.BoxGeometry(
            WINDOW_WIDTH +
              0.16,
            0.07,
            0.08
          )
        : new THREE.BoxGeometry(
            0.08,
            0.07,
            WINDOW_WIDTH +
              0.16
          );

    const frameBottom =
      new THREE.Mesh(
        frameHorizontalGeometry,
        frameMaterial
      );

    const frameTop =
      frameBottom.clone();

    frameBottom.position.set(
      horizontal
        ? center.x
        : edge.a.x,

      floorY +
        WINDOW_BOTTOM,

      horizontal
        ? edge.a.z
        : center.z
    );

    frameTop.position.set(
      horizontal
        ? center.x
        : edge.a.x,

      floorY +
        WINDOW_BOTTOM +
        WINDOW_HEIGHT,

      horizontal
        ? edge.a.z
        : center.z
    );

    markHouseElement(
      frameBottom
    );

    markHouseElement(
      frameTop
    );

    parent.add(
      frameBottom,
      frameTop
    );

    /*
    الإطاران الجانبيان
    */

    const verticalGeometry =
      horizontal
        ? new THREE.BoxGeometry(
            0.07,
            WINDOW_HEIGHT +
              0.14,
            0.08
          )
        : new THREE.BoxGeometry(
            0.08,
            WINDOW_HEIGHT +
              0.14,
            0.07
          );

    const frameLeft =
      new THREE.Mesh(
        verticalGeometry,
        frameMaterial
      );

    const frameRight =
      frameLeft.clone();

    if (horizontal) {
      frameLeft.position.set(
        center.x -
          WINDOW_WIDTH / 2,
        floorY +
          WINDOW_BOTTOM +
          WINDOW_HEIGHT / 2,
        edge.a.z
      );

      frameRight.position.set(
        center.x +
          WINDOW_WIDTH / 2,
        floorY +
          WINDOW_BOTTOM +
          WINDOW_HEIGHT / 2,
        edge.a.z
      );
    } else {
      frameLeft.position.set(
        edge.a.x,
        floorY +
          WINDOW_BOTTOM +
          WINDOW_HEIGHT / 2,
        center.z -
          WINDOW_WIDTH / 2
      );

      frameRight.position.set(
        edge.a.x,
        floorY +
          WINDOW_BOTTOM +
          WINDOW_HEIGHT / 2,
        center.z +
          WINDOW_WIDTH / 2
      );
    }

    markHouseElement(
      frameLeft
    );

    markHouseElement(
      frameRight
    );

    parent.add(
      frameLeft,
      frameRight
    );
  }

  /*
  =======================================================
  الأثاث
  =======================================================
  */

  function buildFurniture(
    parent,
    room,
    floorY
  ) {
    switch (
      room.type
    ) {
      case "bedroom":
        buildBedroomFurniture(
          parent,
          room,
          floorY
        );
        break;

      case "masterBedroom":
        buildMasterBedroomFurniture(
          parent,
          room,
          floorY
        );
        break;

      case "living":
        buildLivingFurniture(
          parent,
          room,
          floorY
        );
        break;

      case "majlis":
        buildMajlisFurniture(
          parent,
          room,
          floorY
        );
        break;

      case "kitchen":
        buildKitchenFurniture(
          parent,
          room,
          floorY
        );
        break;

      case "bathroom":
        buildBathroomFurniture(
          parent,
          room,
          floorY
        );
        break;

      case "dining":
        buildDiningFurniture(
          parent,
          room,
          floorY
        );
        break;

      case "laundry":
        buildLaundryFurniture(
          parent,
          room,
          floorY
        );
        break;

      default:
        break;
    }
  }

  /*
  =======================================================
  غرفة نوم
  =======================================================
  */

  function buildBedroomFurniture(
    parent,
    room,
    floorY
  ) {
    const x =
      room.x +
      room.width / 2;

    const z =
      room.y +
      room.height / 2;

    createFurnitureBox(
      parent,
      2.0,
      0.45,
      1.5,
      x,
      floorY + 0.42,
      z - 0.25,
      COLORS.furniture
    );

    createFurnitureBox(
      parent,
      1.65,
      0.16,
      0.38,
      x,
      floorY + 0.7,
      z - 0.83,
      COLORS.furnitureLight
    );

    createFurnitureBox(
      parent,
      1.4,
      1.8,
      0.45,
      room.x + 0.5,
      floorY + 0.9,
      room.y +
        room.height -
        0.5,
      COLORS.furniture
    );

    createFurnitureBox(
      parent,
      0.45,
      0.45,
      0.45,
      x - 1.25,
      floorY + 0.35,
      z - 0.2,
      COLORS.furnitureLight
    );
  }

  /*
  =======================================================
  غرفة النوم الرئيسية
  =======================================================
  */

  function buildMasterBedroomFurniture(
    parent,
    room,
    floorY
  ) {
    const x =
      room.x +
      room.width / 2;

    const z =
      room.y +
      room.height / 2;

    createFurnitureBox(
      parent,
      2.3,
      0.5,
      1.8,
      x,
      floorY + 0.45,
      z - 0.15,
      COLORS.furniture
    );

    createFurnitureBox(
      parent,
      2.3,
      1.0,
      0.14,
      x,
      floorY + 0.95,
      z - 1.0,
      COLORS.furnitureLight
    );

    createFurnitureBox(
      parent,
      1.65,
      1.9,
      0.5,
      room.x + 0.45,
      floorY + 0.95,
      room.y +
        room.height -
        0.55,
      COLORS.furniture
    );

    createFurnitureBox(
      parent,
      0.45,
      0.45,
      0.45,
      x - 1.4,
      floorY + 0.35,
      z - 0.15,
      COLORS.furnitureLight
    );

    createFurnitureBox(
      parent,
      0.45,
      0.45,
      0.45,
      x + 1.4,
      floorY + 0.35,
      z - 0.15,
      COLORS.furnitureLight
    );
  }

  /*
  =======================================================
  الصالة
  =======================================================
  */

  function buildLivingFurniture(
    parent,
    room,
    floorY
  ) {
    const x =
      room.x +
      room.width / 2;

    const z =
      room.y +
      room.height / 2;

    createFurnitureBox(
      parent,
      Math.min(
        2.9,
        room.width * 0.65
      ),
      0.6,
      0.8,
      x,
      floorY + 0.45,
      z - 1.0,
      COLORS.furniture
    );

    createFurnitureBox(
      parent,
      0.8,
      0.6,
      2.2,
      x - 1.45,
      floorY + 0.45,
      z + 0.15,
      COLORS.furniture
    );

    createFurnitureBox(
      parent,
      1.35,
      0.3,
      0.8,
      x,
      floorY + 0.3,
      z + 0.55,
      COLORS.furnitureLight
    );
  }

  /*
  =======================================================
  المجلس
  =======================================================
  */

  function buildMajlisFurniture(
    parent,
    room,
    floorY
  ) {
    const x =
      room.x +
      room.width / 2;

    const z =
      room.y +
      room.height / 2;

    createFurnitureBox(
      parent,
      2.8,
      0.55,
      0.65,
      x,
      floorY + 0.48,
      z - 1.15,
      COLORS.furniture
    );

    createFurnitureBox(
      parent,
      0.65,
      0.55,
      2.5,
      x - 1.4,
      floorY + 0.48,
      z,
      COLORS.furniture
    );

    createFurnitureBox(
      parent,
      0.65,
      0.55,
      2.5,
      x + 1.4,
      floorY + 0.48,
      z,
      COLORS.furniture
    );

    createFurnitureBox(
      parent,
      1.2,
      0.3,
      0.7,
      x,
      floorY + 0.3,
      z + 0.35,
      COLORS.furnitureLight
    );
  }

  /*
  =======================================================
  المطبخ
  =======================================================
  */

  function buildKitchenFurniture(
    parent,
    room,
    floorY
  ) {
    const x =
      room.x;

    const z =
      room.y;

    createFurnitureBox(
      parent,
      Math.max(
        1.8,
        room.width - 0.5
      ),
      0.9,
      0.55,
      x +
        room.width / 2,
      floorY + 0.55,
      z + 0.45,
      COLORS.furniture
    );

    if (
      room.width >= 3
    ) {
      createFurnitureBox(
        parent,
        1.5,
        0.9,
        0.7,
        x +
          room.width / 2,
        floorY + 0.55,
        z +
          room.height -
          0.65,
        COLORS.furnitureLight
      );
    }

    /*
    ثلاجة
    */

    createFurnitureBox(
      parent,
      0.65,
      1.8,
      0.65,
      room.x +
        room.width -
        0.5,
      floorY + 0.9,
      room.y +
        room.height -
        0.5,
      0xe2e2df
    );
  }

  /*
  =======================================================
  الحمام
  =======================================================
  */

  function buildBathroomFurniture(
    parent,
    room,
    floorY
  ) {
    const x =
      room.x +
      room.width / 2;

    const z =
      room.y +
      room.height / 2;

    createFurnitureBox(
      parent,
      0.75,
      0.75,
      0.45,
      x,
      floorY + 0.5,
      room.y + 0.45,
      COLORS.furnitureLight
    );

    createFurnitureCylinder(
      parent,
      0.42,
      0.55,
      x - 0.4,
      floorY + 0.3,
      z + 0.45,
      0xffffff
    );

    createFurnitureCylinder(
      parent,
      0.55,
      0.08,
      x + 0.4,
      floorY + 0.08,
      z + 0.35,
      COLORS.window
    );
  }

  /*
  =======================================================
  غرفة الطعام
  =======================================================
  */

  function buildDiningFurniture(
    parent,
    room,
    floorY
  ) {
    const x =
      room.x +
      room.width / 2;

    const z =
      room.y +
      room.height / 2;

    createFurnitureBox(
      parent,
      2.0,
      0.18,
      1.1,
      x,
      floorY + 0.8,
      z,
      COLORS.furniture
    );

    const chairs = [
      [0, -0.85],
      [0, 0.85],
      [-1.2, 0],
      [1.2, 0],
    ];

    chairs.forEach(
      ([dx, dz]) => {
        createFurnitureBox(
          parent,
          0.42,
          0.75,
          0.42,
          x + dx,
          floorY + 0.4,
          z + dz,
          COLORS.furnitureLight
        );
      }
    );
  }

  /*
  =======================================================
  غرفة الغسيل
  =======================================================
  */

  function buildLaundryFurniture(
    parent,
    room,
    floorY
  ) {
    const x =
      room.x +
      room.width / 2;

    const z =
      room.y +
      room.height / 2;

    createFurnitureBox(
      parent,
      0.65,
      0.8,
      0.65,
      x - 0.42,
      floorY + 0.42,
      z,
      0xffffff
    );

    createFurnitureBox(
      parent,
      0.65,
      0.8,
      0.65,
      x + 0.42,
      floorY + 0.42,
      z,
      0xe0e0e0
    );
  }

  /*
  =======================================================
  الدرج الداخلي
  =======================================================
  */

  function buildStairs(
    parent,
    stairs,
    floorY
  ) {
    if (!stairs) {
      return;
    }

    const group =
      new THREE.Group();

    group.name =
      "INTERNAL_STAIRS";

    group.userData.houseElement =
      true;

    parent.add(
      group
    );

    const width =
      Number(stairs.width) || 2.5;

    const depth =
      Number(stairs.height) || 4;

    const x =
      Number(stairs.x) || 0;

    const z =
      Number(stairs.y) || 0;

    const stepCount = 14;

    const stepDepth =
      depth /
      stepCount;

    const totalRise =
      FLOOR_HEIGHT -
      0.35;

    const stepRise =
      totalRise /
      stepCount;

    /*
    ================================================
    الدرج
    ================================================
    */

    for (
      let i = 0;
      i < stepCount;
      i++
    ) {
      const stepGeometry =
        new THREE.BoxGeometry(
          width * 0.78,
          stepRise *
            (i + 1),
          stepDepth
        );

      const stepMaterial =
        new THREE.MeshStandardMaterial({
          color:
            COLORS.stairs,
          roughness: 0.72,
        });

      const step =
        new THREE.Mesh(
          stepGeometry,
          stepMaterial
        );

      step.position.set(
        x +
          width / 2,
        floorY +
          (stepRise *
            (i + 1)) /
            2,
        z +
          stepDepth *
            i +
          stepDepth / 2
      );

      step.castShadow = true;
      step.receiveShadow = true;

      markHouseElement(
        step
      );

      group.add(
        step
      );
    }

    /*
    ================================================
    الدرابزين
    ================================================
    */

    const railMaterial =
      new THREE.MeshStandardMaterial({
        color:
          COLORS.stairsRail,
        metalness: 0.65,
        roughness: 0.3,
      });

    const rail =
      new THREE.Mesh(
        new THREE.BoxGeometry(
          0.06,
          1.0,
          depth * 0.82
        ),
        railMaterial
      );

    rail.position.set(
      x +
        width * 0.15,
      floorY +
        1.35,
      z +
        depth / 2
    );

    markHouseElement(
      rail
    );

    group.add(
      rail
    );
  }

  /*
  =======================================================
  السقف
  =======================================================
  */

  function buildRoof(
    parent,
    house
  ) {
    const width =
      Number(house.width) || 10;

    const length =
      Number(house.length) || 10;

    const roofY =
      floorCount *
        FLOOR_HEIGHT -
      0.05;

    /*
    السقف الأساسي
    */

    const roof =
      new THREE.Mesh(
        new THREE.BoxGeometry(
          width + 0.55,
          0.28,
          length + 0.55
        ),
        new THREE.MeshStandardMaterial({
          color:
            COLORS.roof,
          roughness: 0.78,
        })
      );

    roof.position.set(
      width / 2,
      roofY,
      length / 2
    );

    roof.castShadow = true;

    markHouseElement(
      roof
    );

    parent.add(
      roof
    );

    /*
    حافة السقف الأمامية
    */

    createRoofEdge(
      parent,
      width + 0.75,
      0.18,
      0.18,
      width / 2,
      roofY + 0.08,
      -0.36
    );

    /*
    الخلفية
    */

    createRoofEdge(
      parent,
      width + 0.75,
      0.18,
      0.18,
      width / 2,
      roofY + 0.08,
      length + 0.36
    );

    /*
    اليمين
    */

    createRoofEdge(
      parent,
      0.18,
      0.18,
      length + 0.75,
      -0.36,
      roofY + 0.08,
      length / 2
    );

    /*
    اليسار
    */

    createRoofEdge(
      parent,
      0.18,
      0.18,
      length + 0.75,
      width + 0.36,
      roofY + 0.08,
      length / 2
    );

    /*
    بروز ديكوري أعلى السقف
    */

    const cap =
      new THREE.Mesh(
        new THREE.BoxGeometry(
          width * 0.35,
          0.18,
          length * 0.35
        ),
        new THREE.MeshStandardMaterial({
          color:
            COLORS.roofDark,
          roughness: 0.75,
        })
      );

    cap.position.set(
      width / 2,
      roofY + 0.2,
      length / 2
    );

    markHouseElement(
      cap
    );

    parent.add(
      cap
    );
  }

  /*
  =======================================================
  حافة السقف
  =======================================================
  */

  function createRoofEdge(
    parent,
    width,
    height,
    depth,
    x,
    y,
    z
  ) {
    const mesh =
      new THREE.Mesh(
        new THREE.BoxGeometry(
          width,
          height,
          depth
        ),
        new THREE.MeshStandardMaterial({
          color:
            COLORS.roofDark,
          roughness: 0.75,
        })
      );

    mesh.position.set(
      x,
      y,
      z
    );

    mesh.castShadow = true;

    markHouseElement(
      mesh
    );

    parent.add(
      mesh
    );
  }

  /*
  =======================================================
  الحديقة
  =======================================================
  */

  function buildGarden(
    parent,
    house
  ) {
    const width =
      Number(house.width) || 10;

    const length =
      Number(house.length) || 10;

    /*
    مساحة أمامية
    */

    const garden =
      new THREE.Mesh(
        new THREE.BoxGeometry(
          width + 1,
          0.06,
          Math.max(
            3,
            length * 0.28
          )
        ),
        new THREE.MeshStandardMaterial({
          color:
            COLORS.garden,
          roughness: 1,
        })
      );

    garden.position.set(
      width / 2,
      0.01,
      length +
        Math.max(
          1.5,
          length * 0.14
        )
    );

    garden.receiveShadow = true;

    markHouseElement(
      garden
    );

    parent.add(
      garden
    );

    /*
    ممر الدخول
    */

    const path =
      new THREE.Mesh(
        new THREE.BoxGeometry(
          Math.min(
            2.2,
            width * 0.2
          ),
          0.07,
          Math.max(
            2.5,
            length * 0.25
          )
        ),
        new THREE.MeshStandardMaterial({
          color:
            0xc7c1b6,
          roughness: 0.85,
        })
      );

    path.position.set(
      width / 2,
      0.045,
      length +
        Math.max(
          0.7,
          length * 0.07
        )
    );

    markHouseElement(
      path
    );

    parent.add(
      path
    );

    /*
    الأشجار
    */

    buildTree(
      parent,
      1.2,
      length + 1.5
    );

    buildTree(
      parent,
      width - 1.2,
      length + 1.5
    );
  }

  /*
  =======================================================
  شجرة
  =======================================================
  */

  function buildTree(
    parent,
    x,
    z
  ) {
    const trunk =
      new THREE.Mesh(
        new THREE.CylinderGeometry(
          0.13,
          0.19,
          1.35,
          10
        ),
        new THREE.MeshStandardMaterial({
          color:
            COLORS.door,
          roughness: 0.9,
        })
      );

    trunk.position.set(
      x,
      0.67,
      z
    );

    trunk.castShadow = true;

    markHouseElement(
      trunk
    );

    parent.add(
      trunk
    );

    const leaves =
      new THREE.Mesh(
        new THREE.SphereGeometry(
          0.85,
          18,
          16
        ),
        new THREE.MeshStandardMaterial({
          color:
            COLORS.tree,
          roughness: 0.95,
        })
      );

    leaves.position.set(
      x,
      1.75,
      z
    );

    leaves.castShadow = true;

    markHouseElement(
      leaves
    );

    parent.add(
      leaves
    );
  }

  /*
  =======================================================
  المواقف
  =======================================================
  */

  function buildParking(
    parent,
    house
  ) {
    const count =
      Math.max(
        0,
        Number(
          house.parking
        ) || 0
      );

    if (
      count <= 0
    ) {
      return;
    }

    const width =
      Number(house.width) || 10;

    const length =
      Number(house.length) || 10;

    const parkingWidth =
      Math.min(
        width + 1,
        Math.max(
          4,
          count * 2.6
        )
      );

    const parking =
      new THREE.Mesh(
        new THREE.BoxGeometry(
          parkingWidth,
          0.06,
          5.4
        ),
        new THREE.MeshStandardMaterial({
          color:
            COLORS.parking,
          roughness: 0.95,
        })
      );

    parking.position.set(
      width / 2,
      0.03,
      -2.8
    );

    parking.receiveShadow = true;

    markHouseElement(
      parking
    );

    parent.add(
      parking
    );

    /*
    السيارات
    */

    const spacing =
      Math.min(
        2.55,
        parkingWidth /
          count
      );

    for (
      let i = 0;
      i < count;
      i++
    ) {
      const x =
        width / 2 -
        ((count - 1) *
          spacing) /
          2 +
        i * spacing;

      buildCar(
        parent,
        x,
        0.3,
        -2.8
      );
    }
  }

  /*
  =======================================================
  سيارة
  =======================================================
  */

  function buildCar(
    parent,
    x,
    y,
    z
  ) {
    const body =
      new THREE.Mesh(
        new THREE.BoxGeometry(
          1.8,
          0.52,
          3.7
        ),
        new THREE.MeshStandardMaterial({
          color:
            0x42464a,
          roughness: 0.42,
          metalness: 0.2,
        })
      );

    body.position.set(
      x,
      y + 0.25,
      z
    );

    body.castShadow = true;

    markHouseElement(
      body
    );

    parent.add(
      body
    );

    const roof =
      new THREE.Mesh(
        new THREE.BoxGeometry(
          1.45,
          0.42,
          1.85
        ),
        new THREE.MeshStandardMaterial({
          color:
            0x70787c,
          roughness: 0.35,
          metalness: 0.15,
        })
      );

    roof.position.set(
      x,
      y + 0.7,
      z
    );

    roof.castShadow = true;

    markHouseElement(
      roof
    );

    parent.add(
      roof
    );

    /*
    عجلات
    */

    const wheelMaterial =
      new THREE.MeshStandardMaterial({
        color:
          0x202020,
        roughness: 0.85,
      });

    const wheelPositions = [
      [-0.82, -1.15],
      [0.82, -1.15],
      [-0.82, 1.15],
      [0.82, 1.15],
    ];

    wheelPositions.forEach(
      ([dx, dz]) => {
        const wheel =
          new THREE.Mesh(
            new THREE.CylinderGeometry(
              0.28,
              0.28,
              0.16,
              16
            ),
            wheelMaterial
          );

        wheel.rotation.z =
          Math.PI / 2;

        wheel.position.set(
          x + dx,
          y + 0.18,
          z + dz
        );

        markHouseElement(
          wheel
        );

        parent.add(
          wheel
        );
      }
    );
  }

  /*
  =======================================================
  Box للأثاث
  =======================================================
  */

  function createFurnitureBox(
    parent,
    width,
    height,
    depth,
    x,
    y,
    z,
    color
  ) {
    const object =
      new THREE.Mesh(
        new THREE.BoxGeometry(
          width,
          height,
          depth
        ),
        new THREE.MeshStandardMaterial({
          color,
          roughness: 0.7,
        })
      );

    object.position.set(
      x,
      y,
      z
    );

    object.castShadow = true;
    object.receiveShadow = true;

    markHouseElement(
      object
    );

    parent.add(
      object
    );

    return object;
  }

  /*
  =======================================================
  Cylinder للأثاث
  =======================================================
  */

  function createFurnitureCylinder(
    parent,
    radius,
    height,
    x,
    y,
    z,
    color
  ) {
    const object =
      new THREE.Mesh(
        new THREE.CylinderGeometry(
          radius,
          radius,
          height,
          24
        ),
        new THREE.MeshStandardMaterial({
          color,
          roughness: 0.65,
        })
      );

    object.position.set(
      x,
      y,
      z
    );

    object.castShadow = true;

    markHouseElement(
      object
    );

    parent.add(
      object
    );

    return object;
  }

  /*
  =======================================================
  ألوان الغرف
  =======================================================
  */

  function getRoomColor(
    type
  ) {
    switch (type) {
      case "living":
        return COLORS.living;

      case "majlis":
        return COLORS.majlis;

      case "kitchen":
        return COLORS.kitchen;

      case "bedroom":
        return COLORS.bedroom;

      case "masterBedroom":
        return COLORS.masterBedroom;

      case "bathroom":
        return COLORS.bathroom;

      case "dining":
        return COLORS.dining;

      case "laundry":
        return COLORS.laundry;

      default:
        return COLORS.floor;
    }
  }

  /*
  =======================================================
  عنوان الطابق
  =======================================================
  */

  function buildFloorLabel(
    parent,
    house,
    floorIndex
  ) {
    const width =
      Number(house.width) || 10;

    const length =
      Number(house.length) || 10;

    const label =
      createTextSprite(
        floorIndex === 0
          ? "الدور الأرضي"
          : `الدور ${floorIndex}`,
        3.4,
        0.65
      );

    label.position.set(
      width / 2,
      floorIndex *
          FLOOR_HEIGHT +
        WALL_HEIGHT +
        0.2,
      length / 2
    );

    markHouseElement(
      label
    );

    parent.add(
      label
    );
  }

  /*
  =======================================================
  Text Sprite
  =======================================================
  */

  function createTextSprite(
    text,
    width,
    height
  ) {
    const canvas =
      document.createElement(
        "canvas"
      );

    canvas.width = 512;
    canvas.height = 128;

    const ctx =
      canvas.getContext(
        "2d"
      );

    ctx.clearRect(
      0,
      0,
      canvas.width,
      canvas.height
    );

    ctx.fillStyle =
      "rgba(25,25,25,0.78)";

    ctx.beginPath();

    ctx.roundRect(
      10,
      10,
      492,
      108,
      25
    );

    ctx.fill();

    ctx.fillStyle =
      "#ffffff";

    ctx.font =
      "bold 42px Arial";

    ctx.textAlign =
      "center";

    ctx.textBaseline =
      "middle";

    ctx.fillText(
      text,
      256,
      64
    );

    const texture =
      new THREE.CanvasTexture(
        canvas
      );

    texture.needsUpdate =
      true;

    const sprite =
      new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: texture,
          transparent: true,
          depthTest: false,
        })
      );

    sprite.scale.set(
      width,
      height,
      1
    );

    return sprite;
  }

  /*
  =======================================================
  علامة عنصر المنزل
  =======================================================
  */

  function markHouseElement(
    object
  ) {
    object.userData.houseElement =
      true;
  }

  /*
  =======================================================
  الكاميرا
  =======================================================
  */

  function focusCamera(
    house
  ) {
    const camera =
      cameraRef.current;

    const controls =
      controlsRef.current;

    if (
      !camera ||
      !controls
    ) {
      return;
    }

    const width =
      Number(house.width) || 10;

    const length =
      Number(house.length) || 10;

    const maxDimension =
      Math.max(
        width,
        length
      );

    const distance =
      Math.max(
        15,
        maxDimension * 1.65
      );

    const totalHeight =
      floorCount *
      FLOOR_HEIGHT;

    camera.position.set(
      width / 2 +
        distance,
      totalHeight * 0.75 +
        distance * 0.48,
      length / 2 +
        distance
    );

    controls.target.set(
      width / 2,
      totalHeight * 0.38,
      length / 2
    );

    controls.update();
  }

  /*
  =======================================================
  المنظور العلوي
  =======================================================
  */

  function topView() {
    const camera =
      cameraRef.current;

    const controls =
      controlsRef.current;

    if (
      !camera ||
      !controls
    ) {
      return;
    }

    const width =
      Number(house.width) || 10;

    const length =
      Number(house.length) || 10;

    camera.position.set(
      width / 2,
      Math.max(
        width,
        length
      ) * 1.55,
      length / 2
    );

    controls.target.set(
      width / 2,
      0,
      length / 2
    );

    controls.update();
  }

  /*
  =======================================================
  المنظور الأمامي
  =======================================================
  */

  function frontView() {
    const camera =
      cameraRef.current;

    const controls =
      controlsRef.current;

    if (
      !camera ||
      !controls
    ) {
      return;
    }

    const width =
      Number(house.width) || 10;

    const length =
      Number(house.length) || 10;

    const totalHeight =
      floorCount *
      FLOOR_HEIGHT;

    camera.position.set(
      width / 2,
      totalHeight * 0.65,
      length * 2
    );

    controls.target.set(
      width / 2,
      totalHeight * 0.42,
      length / 2
    );

    controls.update();
  }

  /*
  =======================================================
  إعادة الكاميرا
  =======================================================
  */

  function resetCamera() {
    focusCamera(
      house
    );
  }

  /*
  =======================================================
  UI
  =======================================================
  */

  return (
    <div className="house-3d-wrapper">

      <div className="house-3d-toolbar">

        <div className="view-buttons">

          <button
            type="button"
            className={
              viewMode === "house"
                ? "active"
                : ""
            }
            onClick={() =>
              setViewMode(
                "house"
              )
            }
          >
            🏠 المنزل كامل
          </button>

          <button
            type="button"
            className={
              viewMode === "floor"
                ? "active"
                : ""
            }
            onClick={() =>
              setViewMode(
                "floor"
              )
            }
          >
            ▦ عرض الدور
          </button>

          <button
            type="button"
            onClick={
              topView
            }
          >
            ⬆️ علوي
          </button>

          <button
            type="button"
            onClick={
              frontView
            }
          >
            👁️ أمامي
          </button>

          <button
            type="button"
            onClick={
              resetCamera
            }
          >
            🔄 إعادة
          </button>

        </div>

        <div className="floor-buttons">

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
                  selectedFloor ===
                  index
                    ? "active"
                    : ""
                }
                onClick={() => {
                  setSelectedFloor(
                    index
                  );

                  setViewMode(
                    "floor"
                  );
                }}
              >
                {index === 0
                  ? "الأرضي"
                  : `الدور ${index}`}
              </button>

            )
          )}

        </div>

      </div>

      <div
        ref={mountRef}
        className="house-3d-canvas"
      />

      <div className="house-3d-info">

        <div className="info-card">
          <span>
            المساحة
          </span>

          <strong>
            {(
              Number(
                house.width
              ) *
              Number(
                house.length
              )
            ).toFixed(0)}{" "}
            م²
          </strong>
        </div>

        <div className="info-card">
          <span>
            الأدوار
          </span>

          <strong>
            {floorCount}
          </strong>
        </div>

        <div className="info-card">
          <span>
            غرف النوم
          </span>

          <strong>
            {house.bedrooms}
          </strong>
        </div>

        <div className="info-card">
          <span>
            الحمامات
          </span>

          <strong>
            {house.bathrooms}
          </strong>
        </div>

        <div className="info-card">
          <span>
            المواقف
          </span>

          <strong>
            {house.parking || 0}
          </strong>
        </div>

      </div>

      <div className="house-3d-hint">

        🖱️ اسحب للدوران
        &nbsp; • &nbsp;
        عجلة الماوس للتكبير والتصغير
        &nbsp; • &nbsp;
        الزر الأيمن للتحريك

      </div>

    </div>
  );
}

/*
=========================================================
تنظيف المشهد
=========================================================
*/

function disposeObject(
  object
) {
  object.traverse(
    child => {
      if (
        child.geometry
      ) {
        child.geometry.dispose();
      }

      if (
        child.material
      ) {
        disposeMaterial(
          child.material
        );
      }
    }
  );
}

/*
=========================================================
تنظيف Material
=========================================================
*/

function disposeMaterial(
  material
) {
  if (
    Array.isArray(
      material
    )
  ) {
    material.forEach(
      disposeMaterial
    );

    return;
  }

  if (
    material.map
  ) {
    material.map.dispose();
  }

  if (
    material.normalMap
  ) {
    material.normalMap.dispose();
  }

  if (
    material.roughnessMap
  ) {
    material.roughnessMap.dispose();
  }

  if (
    material.metalnessMap
  ) {
    material.metalnessMap.dispose();
  }

  material.dispose();
}

export default House3D;