import { Canvas } from '@react-three/fiber'
import { useGLTF, Grid, Html } from '@react-three/drei'
import { useRef, useEffect, useState, Suspense, createContext, useContext, useCallback } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import './App.css'
import { getProject, types } from '@theatre/core'
import studio from '@theatre/studio'

// Context for sharing character position and collision objects
const CharacterContext = createContext(null)
const CollisionContext = createContext(null)

// Initialize Theatre.js Studio (only in development)
if (process.env.NODE_ENV === 'development') {
  studio.initialize()
}

// Create Theatre.js project
const project = getProject('Camera Intro')

// Create sheet for intro animation sequence
const sheet = project.sheet('Intro Sequence')

// Create Theatre.js camera object OUTSIDE component to prevent re-creation
// Intro animation: Start far (15, 12, 15) and animate to close (0, 4, 6)
const cameraTheatreObj = sheet.object('Camera', {
  positionX: types.number(15, { range: [-50, 50] }),
  positionY: types.number(12, { range: [0, 30] }),
  positionZ: types.number(15, { range: [-50, 50] }),
  angle: types.number(-0.8, { range: [-Math.PI * 2, Math.PI * 2] }),
  pitch: types.number(0.4, { range: [-Math.PI / 2, Math.PI / 2] })
})

// Animation duration
const INTRO_DURATION = 4 // seconds

// 🎮 HALAMAN CHARACTER CONTROLLER
function CharacterControllerPage({ onNavigate }) {
  return (
    <div style={{ width: '100vw', height: '100vh' }}>
      <Canvas
        camera={{ position: [0, 4, 6], fov: 60 }}
        shadows
      >
        <Suspense fallback={<Html center><div style={{ color: 'white' }}>Loading Character...</div></Html>}>
          <CharacterScene />
        </Suspense>
      </Canvas>

      {/* Navigation */}
      <button
        onClick={() => onNavigate('home')}
        style={{
          position: 'absolute',
          top: '20px',
          left: '20px',
          padding: '12px 20px',
          background: 'rgba(0, 0, 0, 0.8)',
          color: 'white',
          border: '1px solid rgba(255, 255, 255, 0.3)',
          borderRadius: '8px',
          cursor: 'pointer',
          backdropFilter: 'blur(10px)',
          fontFamily: 'Arial, sans-serif',
          fontSize: '14px',
          transition: 'all 0.3s',
          zIndex: 1000
        }}
      >
        ← Back to Home
      </button>


      {/* Controls Info */}
      <div style={{
        position: 'absolute',
        bottom: '20px',
        left: '20px',
        background: 'rgba(0, 0, 0, 0.8)',
        color: 'white',
        padding: '15px',
        borderRadius: '8px',
        fontFamily: 'Arial, sans-serif',
        fontSize: '12px',
        zIndex: 1000
      }}>
        <div><strong>Movement (Camera-Relative):</strong></div>
        <div>W/↑: Forward | S/↓: Backward</div>
        <div>A/←: Left | D/→: Right</div>
        <div>Shift: Run</div>
        <div style={{ marginTop: '10px' }}><strong>Camera:</strong></div>
        <div>Drag Mouse: Rotate (360° horizontal, limited vertical)</div>
        <div>Mouse Wheel: Zoom In/Out</div>
      </div>
    </div>
  )
}

// 🏭 WAREHOUSE MODEL COMPONENT
function WarehouseModel() {
  const { scene } = useGLTF('/model/model gudang.gltf')
  const warehouseRef = useRef()
  const { setCollisionObjects } = useContext(CollisionContext)
  const [boundingBox, setBoundingBox] = useState(null)

  useEffect(() => {
    if (warehouseRef.current) {
      // Enable shadows for warehouse
      scene.traverse((child) => {
        if (child.isMesh) {
          child.castShadow = true
          child.receiveShadow = true
        }
      })

      // Calculate bounding box automatically from model
      const box = new THREE.Box3().setFromObject(warehouseRef.current)

      console.log('📦 Original bounding box:', box)

      // Shrink box on all sides to fit closer to walls
      // Increase shrink amount to compensate for open doors extending the box
      const shrinkX = 0.5 // Shrink on X axis (width) - increased for tighter fit
      const shrinkZ = 0.5 // Shrink MORE on Z axis to cut off open doors - increased

      box.min.x += shrinkX
      box.max.x -= shrinkX
      box.min.z += shrinkZ
      box.max.z -= shrinkZ

      // Register warehouse collision box
      setCollisionObjects([{
        type: 'box',
        box: box,
        object: warehouseRef.current
      }])

      setBoundingBox(box)

      console.log('🏭 Warehouse collision box (adjusted):', box)
      console.log('📦 Box dimensions:', {
        width: box.max.x - box.min.x,
        depth: box.max.z - box.min.z,
        height: box.max.y - box.min.y
      })
    }
  }, [scene, setCollisionObjects])

  return (
    <>
      <group ref={warehouseRef} position={[15, 0, 0]} castShadow receiveShadow>
        <primitive object={scene} scale={3} />
      </group>

      {/* Debug: Show collision box wireframe */}
      {boundingBox && (
        <mesh position={[
          (boundingBox.min.x + boundingBox.max.x) / 2,
          (boundingBox.min.y + boundingBox.max.y) / 2,
          (boundingBox.min.z + boundingBox.max.z) / 2
        ]}>
          <boxGeometry args={[
            boundingBox.max.x - boundingBox.min.x,
            boundingBox.max.y - boundingBox.min.y,
            boundingBox.max.z - boundingBox.min.z
          ]} />
          <meshBasicMaterial color="#ff0000" wireframe transparent opacity={0.3} />
        </mesh>
      )}
    </>
  )
}

// 🎯 CHARACTER SCENE COMPONENT
function CharacterScene() {
  const [characterState, setCharacterState] = useState({
    position: { x: 0, y: 0, z: 0 },
    rotation: 0
  })

  const [collisionObjects, setCollisionObjects] = useState([])

  return (
    <CollisionContext.Provider value={{ collisionObjects, setCollisionObjects }}>
      <CharacterContext.Provider value={{ characterState, setCharacterState }}>
        {/* White Background */}
        <color attach="background" args={['#ffffff']} />

      {/* Fog for depth */}
      <fog attach="fog" args={['#ffffff', 10, 50]} />

      {/* White Grid */}
      <Grid
        position={[0, 0, 0]}
        args={[30, 30]}
        cellSize={1}
        cellThickness={0.5}
        cellColor="#e0e0e0"
        sectionSize={5}
        sectionThickness={1.2}
        sectionColor="#cccccc"
        fadeDistance={40}
        infiniteGrid={true}
      />

      {/* Enhanced Lighting Setup */}
      {/* Ambient light for overall brightness */}
      <ambientLight intensity={0.6} color="#ffffff" />

      {/* Main directional light (sun) with shadows */}
      <directionalLight
        position={[10, 20, 10]}
        intensity={1.5}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-far={50}
        shadow-camera-left={-20}
        shadow-camera-right={20}
        shadow-camera-top={20}
        shadow-camera-bottom={-20}
        shadow-bias={-0.0001}
      />

      {/* Fill light from opposite side */}
      <directionalLight
        position={[-5, 10, -5]}
        intensity={0.5}
        color="#e8f4ff"
      />

      {/* Rim light from behind */}
      <directionalLight
        position={[0, 5, -10]}
        intensity={0.3}
        color="#fff5e6"
      />

      {/* Shadow Receiver Plane (invisible but receives shadows) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]} receiveShadow>
        <planeGeometry args={[100, 100]} />
        <shadowMaterial transparent opacity={0.3} />
      </mesh>

      {/* Character */}
      <ControllableCharacter />

      {/* Warehouse Model */}
      <WarehouseModel />

      {/* Camera Controls - follows character */}
      <CameraController />
      </CharacterContext.Provider>
    </CollisionContext.Provider>
  )
}

// 🚶 CONTROLLABLE CHARACTER COMPONENT - CAMERA-RELATIVE MOVEMENT
function ControllableCharacter() {
  const { scene, animations, materials } = useGLTF('/model/model.gltf')
  const characterRef = useRef()
  const mixerRef = useRef()
  const { setCharacterState } = useContext(CharacterContext)
  const { collisionObjects } = useContext(CollisionContext)

  const [position, setPosition] = useState({ x: 0, y: 0, z: 0 })
  const [rotation, setRotation] = useState(Math.PI)
  const [animationsState, setAnimationsState] = useState({
    course_chapeau: false,
    pose_chapeau: true
  })

  // Current animation action references
  const currentAnimationAction = useRef(null)
  const courseActionRef = useRef(null)
  const poseActionRef = useRef(null)
  const isWalkingMode = useRef(false)

  // Keyboard state (WASD + Arrow keys)
  const keys = useRef({
    KeyW: false,
    KeyS: false,
    KeyA: false,
    KeyD: false,
    ArrowUp: false,
    ArrowDown: false,
    ArrowLeft: false,
    ArrowRight: false,
    ShiftLeft: false
  })

  // Movement state dengan delay
  const movementTimeoutRef = useRef(null)

  // Collision detection function - Only walls with entrance door
  const checkCollision = useCallback((newX, newZ) => {
    if (!collisionObjects || collisionObjects.length === 0) return false

    // Character collision radius - VERY SMALL for precise collision
    const characterRadius = 0.1

    for (const collisionObj of collisionObjects) {
      if (collisionObj.type === 'box' && collisionObj.box) {
        const box = collisionObj.box

        // Calculate box center and dimensions
        const centerX = (box.min.x + box.max.x) / 2
        const centerZ = (box.min.z + box.max.z) / 2

        // Door offset - adjust door position (positive = move right, negative = move left)
        const doorOffsetX = -1.0 // Move door 1 unit to the LEFT from center
        const doorCenterX = centerX + doorOffsetX

        // Wall thickness - thin wall detection for precise collision
        const wallThickness = 0.3

        // Door/entrance size - SMALLER to prevent clipping inside
        const doorWidth = 2.0 // Width of entrance gap (lebar pintu sudah aman)

        // Check FRONT wall (max Z side) - WITH ENTRANCE (offset from center)
        // Only block at the OUTER edge of the wall, not deep inside
        if (
          newZ >= box.max.z - wallThickness &&
          newZ <= box.max.z + characterRadius
        ) {
          // Check if NOT in door area (door is offset from center)
          if (
            newX < doorCenterX - doorWidth / 2 || // Left of door
            newX > doorCenterX + doorWidth / 2    // Right of door
          ) {
            // Hit wall (not door)
            if (newX >= box.min.x - characterRadius && newX <= box.max.x + characterRadius) {
              return true
            }
          }
          // Else: In door area, can pass through!
        }

        // Check BACK wall (min Z side) - WITH ENTRANCE (offset from center)
        // Only block at the OUTER edge of the wall, not deep inside
        if (
          newZ >= box.min.z - characterRadius &&
          newZ <= box.min.z + wallThickness
        ) {
          // Check if NOT in door area
          if (
            newX < doorCenterX - doorWidth / 2 ||
            newX > doorCenterX + doorWidth / 2
          ) {
            if (newX >= box.min.x - characterRadius && newX <= box.max.x + characterRadius) {
              return true
            }
          }
        }

        // Check LEFT wall (min X side) - SOLID (no door)
        // Thicker wall detection for left/right to prevent clipping
        const sideWallThickness = 1.0 // Thicker for side walls
        if (
          newZ >= box.min.z - characterRadius &&
          newZ <= box.max.z + characterRadius &&
          newX >= box.min.x - characterRadius &&
          newX <= box.min.x + sideWallThickness
        ) {
          return true
        }

        // Check RIGHT wall (max X side) - SOLID (no door)
        if (
          newZ >= box.min.z - characterRadius &&
          newZ <= box.max.z + characterRadius &&
          newX >= box.max.x - sideWallThickness &&
          newX <= box.max.x + characterRadius
        ) {
          return true
        }
      }
    }

    return false // No collision
  }, [collisionObjects])

  // Handle movement change dengan delay - defined before useEffect that uses it
  const handleMovementChange = useCallback(() => {
    const { KeyW, KeyS, KeyA, KeyD, ArrowUp, ArrowDown, ArrowLeft, ArrowRight } = keys.current
    const moving = KeyW || KeyS || KeyA || KeyD || ArrowUp || ArrowDown || ArrowLeft || ArrowRight

    // Clear previous timeout
    if (movementTimeoutRef.current) {
      clearTimeout(movementTimeoutRef.current)
    }

    if (moving) {
      // Immediately set moving state when starting to move
      // BOTH animations active when walking
      const newState = {
        course_chapeau: true,
        pose_chapeau: true
      }
      console.log('🎯 Setting WALKING state:', newState)
      setAnimationsState(newState)
      applyModelAnimations(newState)
      updateAnimationUI(newState)
    } else {
      // Delay when stopping to prevent flickering
      movementTimeoutRef.current = setTimeout(() => {
        const newState = {
          course_chapeau: false,
          pose_chapeau: true
        }
        setAnimationsState(newState)
        applyModelAnimations(newState)
        updateAnimationUI(newState)
      }, 200)
    }
  }, []) // Empty deps - using refs so it's safe

  // Setup animation system and shadows
  useEffect(() => {
    console.log('🎬 Available animations:', animations?.map(anim => anim.name))

    if (animations && animations.length > 0) {
      mixerRef.current = new THREE.AnimationMixer(scene)
      console.log('✅ Animation mixer created')

      // Enable shadows for all meshes in the model
      scene.traverse((child) => {
        if (child.isMesh) {
          child.castShadow = true
          child.receiveShadow = true
        }
      })
      console.log('✅ Shadows enabled for model')

      // Set initial mode to idle and apply animation
      isWalkingMode.current = false

      // Find and play initial idle pose animation
      const poseAnimation = animations.find(anim =>
        anim.name.toLowerCase().includes('pose') ||
        anim.name.toLowerCase().includes('idle') ||
        anim.name.toLowerCase().includes('stand')
      )

      if (poseAnimation) {
        const poseAction = mixerRef.current.clipAction(poseAnimation)
        poseAction.reset()
        poseAction.loop = THREE.LoopRepeat
        poseAction.repetitions = Infinity
        poseAction.clampWhenFinished = false
        poseAction.enabled = true
        poseAction.paused = false
        poseAction.timeScale = 1
        poseAction.weight = 1
        poseAction.play()
        poseActionRef.current = poseAction
        currentAnimationAction.current = poseAction
        console.log('✅ Initial IDLE pose animation started:', poseAnimation.name)
      }
    }
  }, [animations, scene])

  // Setup keyboard listeners
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (keys.current.hasOwnProperty(event.code)) {
        keys.current[event.code] = true
        handleMovementChange()
      }
    }

    const handleKeyUp = (event) => {
      if (keys.current.hasOwnProperty(event.code)) {
        keys.current[event.code] = false
        handleMovementChange()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('keyup', handleKeyUp)

    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('keyup', handleKeyUp)
      if (movementTimeoutRef.current) {
        clearTimeout(movementTimeoutRef.current)
      }
    }
  }, [handleMovementChange])

  // Update animation UI
  const updateAnimationUI = (state) => {
    const animationElement = document.getElementById('animation-status')
    if (animationElement) {
      const currentState = state || animationsState
      if (currentState.course_chapeau && currentState.pose_chapeau) {
        animationElement.innerHTML = 'course_chapeau: true + pose_chapeau: true (BOTH ACTIVE)'
        animationElement.style.color = '#00ff00'
      } else if (currentState.pose_chapeau && !currentState.course_chapeau) {
        animationElement.innerHTML = 'pose_chapeau: true (IDLE)'
        animationElement.style.color = '#9C77E7'
      }
    }
  }

  // Apply animations to the model - BOTH animations when walking
  const applyModelAnimations = (animationState) => {
    if (!mixerRef.current || !animations) return

    // Find both animations
    const courseAnimation = animations.find(anim =>
      anim.name.toLowerCase().includes('course') ||
      anim.name.toLowerCase().includes('walk') ||
      anim.name.toLowerCase().includes('run') ||
      anim.name.toLowerCase().includes('move')
    )

    const poseAnimation = animations.find(anim =>
      anim.name.toLowerCase().includes('pose') ||
      anim.name.toLowerCase().includes('idle') ||
      anim.name.toLowerCase().includes('stand')
    )

    // BOTH animations active when walking
    if (animationState.course_chapeau && animationState.pose_chapeau) {
      console.log('🏃 Playing BOTH animations:', courseAnimation?.name, '+', poseAnimation?.name)

      // Only setup if transitioning from idle to walking
      if (!isWalkingMode.current) {
        console.log('🔄 Transitioning to WALKING mode')
        isWalkingMode.current = true

        // Play course_chapeau animation
        if (courseAnimation) {
          const courseAction = mixerRef.current.clipAction(courseAnimation)
          courseAction.reset()
          courseAction.loop = THREE.LoopRepeat
          courseAction.repetitions = Infinity
          courseAction.clampWhenFinished = false
          courseAction.enabled = true
          courseAction.paused = false
          courseAction.timeScale = 1.5
          courseAction.weight = 1
          courseAction.play()
          courseActionRef.current = courseAction
          console.log('▶️ Started course animation')
        }

        // Play pose_chapeau animation simultaneously
        if (poseAnimation) {
          const poseAction = mixerRef.current.clipAction(poseAnimation)
          poseAction.reset()
          poseAction.loop = THREE.LoopRepeat
          poseAction.repetitions = Infinity
          poseAction.clampWhenFinished = false
          poseAction.enabled = true
          poseAction.paused = false
          poseAction.timeScale = 1.5
          poseAction.weight = 1
          poseAction.play()
          poseActionRef.current = poseAction
          console.log('▶️ Started walking pose animation')
        }

        currentAnimationAction.current = courseActionRef.current
      }

      console.log('✅ BOTH animations looping')
    }
    // Only pose_chapeau when idle
    else if (animationState.pose_chapeau && !animationState.course_chapeau) {

      // Only setup if transitioning from walking to idle
      if (isWalkingMode.current) {
        console.log('🔄 Transitioning to IDLE mode')
        isWalkingMode.current = false

        // Stop course animation immediately
        if (courseActionRef.current) {
          courseActionRef.current.stop()
          courseActionRef.current = null
          console.log('⏹️ Stopped course animation')
        }

        // Stop and restart pose animation to ensure only idle pose plays
        if (poseAnimation) {
          // Stop existing pose action
          if (poseActionRef.current) {
            poseActionRef.current.stop()
            poseActionRef.current = null
          }

          // Start fresh idle pose animation
          const poseAction = mixerRef.current.clipAction(poseAnimation)
          poseAction.reset()
          poseAction.loop = THREE.LoopRepeat
          poseAction.repetitions = Infinity
          poseAction.clampWhenFinished = false
          poseAction.enabled = true
          poseAction.paused = false
          poseAction.timeScale = 1
          poseAction.weight = 1
          poseAction.fadeIn(0.1)
          poseAction.play()
          poseActionRef.current = poseAction
          currentAnimationAction.current = poseAction
          console.log('▶️ Started fresh IDLE pose animation (no walking)')
        }
      }

      console.log('✅ IDLE animation active')
    }

    // Apply visual effects
    applyVisualEffects(animationState)
  }

  // Apply visual effects to materials
  const applyVisualEffects = (animationState) => {
    if (!materials) return

    Object.entries(materials).forEach(([name, material]) => {
      if (name.toLowerCase().includes('chapeau') || name.toLowerCase().includes('hat') || name.toLowerCase().includes('cap')) {
        if (animationState.course_chapeau) {
          material.emissive = new THREE.Color(0x00ff00)
          material.emissiveIntensity = 0.4
        } else if (animationState.pose_chapeau) {
          material.emissive = new THREE.Color(0x9C77E7)
          material.emissiveIntensity = 0.3
        }
      }
    })
  }

  // Movement animation frame - CAMERA-RELATIVE MOVEMENT
  useFrame((state, delta) => {
    if (!characterRef.current) return

    // Update animation mixer - CRITICAL for looping
    if (mixerRef.current) {
      mixerRef.current.update(delta)
    }

    // Keep animation alive - force restart if stopped
    if (currentAnimationAction.current) {
      const action = currentAnimationAction.current

      if (!action.isRunning() || action.paused) {
        console.warn('⚠️ Animation stopped unexpectedly! Forcing restart...')
        action.paused = false
        action.enabled = true
        action.loop = THREE.LoopRepeat
        action.repetitions = Infinity
        // Don't change timeScale here - keep whatever was set
        action.play()
      }

      // Double-check loop settings every frame
      if (action.loop !== THREE.LoopRepeat || action.repetitions !== Infinity) {
        console.warn('⚠️ Loop settings changed! Resetting...')
        action.loop = THREE.LoopRepeat
        action.repetitions = Infinity
      }
    }

    const { KeyW, KeyS, KeyA, KeyD, ArrowUp, ArrowDown, ArrowLeft, ArrowRight, ShiftLeft } = keys.current

    // Speed settings
    const baseSpeed = 0.04
    const speed = ShiftLeft ? baseSpeed * 1.8 : baseSpeed

    let newX = position.x
    let newZ = position.z
    let newRotation = rotation

    // Support both WASD and Arrow keys
    const forward = KeyW || ArrowUp
    const backward = KeyS || ArrowDown
    const left = KeyA || ArrowLeft
    const right = KeyD || ArrowRight

    const moving = forward || backward || left || right

    // CAMERA-RELATIVE MOVEMENT
    if (moving) {
      // Get camera angle (yaw only, ignore pitch)
      const camera = state.camera
      const cameraDirection = new THREE.Vector3()
      camera.getWorldDirection(cameraDirection)
      const cameraAngle = Math.atan2(cameraDirection.x, cameraDirection.z)

      // Calculate movement direction relative to camera
      let moveAngle = 0

      if (forward && !backward && !left && !right) {
        // Forward
        moveAngle = cameraAngle
      } else if (backward && !forward && !left && !right) {
        // Backward
        moveAngle = cameraAngle + Math.PI
      } else if (left && !right && !forward && !backward) {
        // Left
        moveAngle = cameraAngle + Math.PI / 2
      } else if (right && !left && !forward && !backward) {
        // Right
        moveAngle = cameraAngle - Math.PI / 2
      } else if (forward && left) {
        // Forward-Left
        moveAngle = cameraAngle + Math.PI / 4
      } else if (forward && right) {
        // Forward-Right
        moveAngle = cameraAngle - Math.PI / 4
      } else if (backward && left) {
        // Backward-Left
        moveAngle = cameraAngle + Math.PI * 3 / 4
      } else if (backward && right) {
        // Backward-Right
        moveAngle = cameraAngle - Math.PI * 3 / 4
      }

      // Calculate new position
      const testX = newX + Math.sin(moveAngle) * speed
      const testZ = newZ + Math.cos(moveAngle) * speed

      // Check collision before applying movement
      if (!checkCollision(testX, testZ)) {
        // No collision, apply movement
        newX = testX
        newZ = testZ
      } else {
        // Collision detected! Try sliding along walls
        // Try moving only on X axis
        if (!checkCollision(testX, newZ)) {
          newX = testX
        }
        // Try moving only on Z axis
        else if (!checkCollision(newX, testZ)) {
          newZ = testZ
        }
        // Else: Can't move, stay in place
      }

      // Character faces movement direction
      newRotation = moveAngle
    }

    if (newX !== position.x || newZ !== position.z) {
      setPosition({ x: newX, y: 0, z: newZ })
    }
    if (newRotation !== rotation) {
      setRotation(newRotation)
    }

    // Update character state for camera
    setCharacterState({
      position: { x: newX, y: 0, z: newZ },
      rotation: newRotation
    })

    // Apply to character
    characterRef.current.position.set(newX, position.y, newZ)
    characterRef.current.rotation.y = newRotation

    // Bounce animation when moving
    if (moving) {
      const bounceSpeed = ShiftLeft ? 10 : 8
      const bounceHeight = ShiftLeft ? 0.03 : 0.02
      const bounce = Math.sin(state.clock.elapsedTime * bounceSpeed) * bounceHeight
      characterRef.current.position.y = bounce
    } else {
      characterRef.current.position.y = 0
    }
  })

  return (
    <group ref={characterRef} castShadow receiveShadow>
      <primitive object={scene} scale={2} castShadow receiveShadow />
    </group>
  )
}

// 🎥 CAMERA CONTROLLER - Follows Character with Mouse Control + Theatre.js Intro
function CameraController() {
  const { camera, gl } = useThree()
  const { characterState } = useContext(CharacterContext)

  // Camera offset and rotation (default distance closer: 6 instead of 10)
  const cameraOffset = useRef({ distance: 6, height: 4, angle: 0, pitch: 0 })
  const isDragging = useRef(false)
  const lastMouseX = useRef(0)
  const lastMouseY = useRef(0)

  // Camera intro animation state
  const [introPlaying, setIntroPlaying] = useState(true)

  // Initialize Theatre.js animation
  useEffect(() => {
    console.log('🎬 Starting Theatre.js camera intro animation...')
    console.log('📝 Use Theatre.js Studio panel to edit the animation!')

    // Play the sequence
    const sequence = sheet.sequence
    sequence.position = 0 // Start from beginning

    const playback = sequence.play({
      range: [0, INTRO_DURATION],
      rate: 1
    })

    // When animation completes
    playback.then(() => {
      console.log('✅ Camera intro animation completed!')
      setIntroPlaying(false)
    })

    return () => {
      // Cleanup: pause sequence
      sequence.pause()
    }
  }, [])

  // Mouse controls - only active after intro
  useEffect(() => {
    if (introPlaying) return // Don't enable controls during intro

    const canvas = gl.domElement

    const handleMouseDown = (e) => {
      if (e.button === 0) { // Left click
        isDragging.current = true
        lastMouseX.current = e.clientX
        lastMouseY.current = e.clientY
      }
    }

    const handleMouseMove = (e) => {
      if (isDragging.current) {
        const deltaX = e.clientX - lastMouseX.current
        const deltaY = e.clientY - lastMouseY.current

        // Horizontal rotation (yaw)
        cameraOffset.current.angle -= deltaX * 0.005

        // Vertical rotation (pitch) - can look down but limited by ground
        cameraOffset.current.pitch += deltaY * 0.005
        // Clamp pitch: -45° (look down) to +70° (look up)
        // Ground collision will prevent going below ground
        cameraOffset.current.pitch = Math.max(-Math.PI / 4, Math.min(Math.PI * 0.39, cameraOffset.current.pitch))

        lastMouseX.current = e.clientX
        lastMouseY.current = e.clientY
      }
    }

    const handleMouseUp = () => {
      isDragging.current = false
    }

    const handleWheel = (e) => {
      e.preventDefault()
      cameraOffset.current.distance += e.deltaY * 0.01
      cameraOffset.current.distance = Math.max(3, Math.min(20, cameraOffset.current.distance))
    }

    canvas.addEventListener('mousedown', handleMouseDown)
    canvas.addEventListener('mousemove', handleMouseMove)
    canvas.addEventListener('mouseup', handleMouseUp)
    canvas.addEventListener('wheel', handleWheel, { passive: false })

    return () => {
      canvas.removeEventListener('mousedown', handleMouseDown)
      canvas.removeEventListener('mousemove', handleMouseMove)
      canvas.removeEventListener('mouseup', handleMouseUp)
      canvas.removeEventListener('wheel', handleWheel)
    }
  }, [gl, introPlaying])

  useFrame(() => {
    if (!characterState) return

    const { position } = characterState

    // If intro is playing, use Theatre.js animated values
    if (introPlaying) {
      const values = cameraTheatreObj.value

      // Apply Theatre.js animated camera position
      camera.position.set(
        values.positionX,
        values.positionY,
        values.positionZ
      )

      // Update camera offset for smooth transition after intro
      cameraOffset.current.angle = values.angle
      cameraOffset.current.pitch = values.pitch

      // Look at character center
      const lookAtTarget = new THREE.Vector3(position.x, position.y + 1, position.z)
      camera.lookAt(lookAtTarget)
    }
    // After intro, use normal follow camera
    else {
      const { distance, height, angle, pitch } = cameraOffset.current

      // Calculate camera position with pitch (vertical rotation)
      const horizontalDistance = distance * Math.cos(pitch)
      const verticalOffset = distance * Math.sin(pitch)

      const cameraX = position.x + Math.sin(angle) * horizontalDistance
      const cameraZ = position.z + Math.cos(angle) * horizontalDistance
      let cameraY = position.y + height + verticalOffset

      // IMPORTANT: Prevent camera from going below ground level
      // Ground is at y = 0, add very small offset (0.1) to stay just above
      const minCameraHeight = 0.1
      cameraY = Math.max(minCameraHeight, cameraY)

      // Smooth camera follow
      camera.position.lerp(new THREE.Vector3(cameraX, cameraY, cameraZ), 0.1)

      // Look at character center
      const lookAtTarget = new THREE.Vector3(position.x, position.y + 1, position.z)
      camera.lookAt(lookAtTarget)
    }
  })

  return null
}

// 🏠 HOME PAGE
function HomePage({ onNavigate }) {
  return (
    <div style={{
      width: '100vw',
      height: '100vh',
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'center',
      alignItems: 'center',
      color: 'white',
      fontFamily: 'Arial, sans-serif'
    }}>
      <h1 style={{ fontSize: '3rem', marginBottom: '20px' }}>3D Character Controller</h1>
      <p style={{ fontSize: '1.2rem', marginBottom: '40px' }}>Cardinal Directions Only</p>
      
      <button 
        onClick={() => onNavigate('character-controller')}
        style={{
          padding: '20px 40px',
          fontSize: '1.2rem',
          background: 'rgba(156, 119, 231, 0.3)',
          color: 'white',
          border: '2px solid #9C77E7',
          borderRadius: '15px',
          cursor: 'pointer',
          backdropFilter: 'blur(10px)',
          transition: 'all 0.3s',
          minWidth: '250px'
        }}
      >
        🎮 Start Character Controller
      </button>

      <div style={{
        marginTop: '50px',
        background: 'rgba(0, 0, 0, 0.3)',
        padding: '25px',
        borderRadius: '15px',
        fontSize: '14px',
        textAlign: 'center',
        maxWidth: '600px'
      }}>
        <h3 style={{ margin: '0 0 15px 0', color: '#9C77E7' }}>🎥 Third-Person Camera System</h3>
        <div style={{ textAlign: 'left' }}>
          <div>✅ <strong>Camera follows character</strong> smoothly</div>
          <div>✅ <strong>Drag mouse horizontally</strong> - Rotate 360° around character</div>
          <div>✅ <strong>Drag mouse vertically</strong> - Tilt camera (-45° to +70°, auto-stops at ground)</div>
          <div>✅ <strong>Mouse wheel</strong> to zoom in/out (3-20 units)</div>
          <div>✅ <strong>WASD or Arrow keys</strong> movement relative to camera direction</div>
          <div>✅ <strong>Diagonal movement</strong> - W+A, W+D, S+A, S+D</div>
          <div>✅ <strong>Theatre.js intro animation</strong> with editable keyframes</div>
          <div>✅ <strong>Both animations active</strong> when walking (course + pose)</div>
        </div>
      </div>
    </div>
  )
}

// 🎯 MAIN APP COMPONENT
function App() {
  const [currentPage, setCurrentPage] = useState('home')

  const renderPage = () => {
    switch (currentPage) {
      case 'home':
        return <HomePage onNavigate={setCurrentPage} />
      case 'character-controller':
        return <CharacterControllerPage onNavigate={setCurrentPage} />
      default:
        return <HomePage onNavigate={setCurrentPage} />
    }
  }

  return renderPage()
}

export default App