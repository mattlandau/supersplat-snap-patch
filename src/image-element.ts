import {
    BLENDEQUATION_ADD,
    BLENDMODE_SRC_ALPHA,
    BLENDMODE_ONE_MINUS_SRC_ALPHA,
    CULLFACE_NONE,
    BlendState,
    BoundingBox,
    Entity,
    Quat,
    ShaderMaterial,
    Texture,
    Vec3
} from 'playcanvas';

import { Element, ElementType } from './element';
import { Serializer } from './serializer';
import { fragmentShader, vertexShader } from './shaders/image-plane-shader';

// a flat, textured plane used to display an imported image (e.g. a PNG) in the scene.
// the mesh child carries a fixed -90deg X rotation so the plane's face (default
// normal +Y) points down local -Z, matching the parent entity's forward axis -
// this is what makes entity.lookAt() orient the visible face toward a target.
class ImageElement extends Element {
    entity: Entity;
    meshEntity: Entity;
    texture: Texture;
    material: ShaderMaterial;
    localBoundStorage: BoundingBox;
    worldBoundStorage = new BoundingBox();

    _name = '';
    _visible = true;

    constructor(texture: Texture, filename: string) {
        super(ElementType.image);

        this.texture = texture;
        this._name = filename;

        this.entity = new Entity('imagePlane');

        this.meshEntity = new Entity('imagePlaneMesh');
        this.meshEntity.addComponent('render', { type: 'plane' });
        this.meshEntity.setLocalEulerAngles(-90, 0, 0);

        const aspect = texture.width / texture.height;
        this.meshEntity.setLocalScale(aspect, 1, 1);

        this.entity.addChild(this.meshEntity);

        const meshInstance = this.meshEntity.render.meshInstances[0];
        this.localBoundStorage = new BoundingBox();
        this.localBoundStorage.setFromTransformedAabb(meshInstance.mesh.aabb, this.meshEntity.getLocalTransform());
    }

    add() {
        const material = new ShaderMaterial({
            uniqueName: `imagePlane-${this.uid}`,
            vertexGLSL: vertexShader,
            fragmentGLSL: fragmentShader
        });
        material.setParameter('imageTex', this.texture);
        material.cull = CULLFACE_NONE;
        material.blendState = new BlendState(
            true,
            BLENDEQUATION_ADD, BLENDMODE_SRC_ALPHA, BLENDMODE_ONE_MINUS_SRC_ALPHA,
            BLENDEQUATION_ADD, BLENDMODE_SRC_ALPHA, BLENDMODE_ONE_MINUS_SRC_ALPHA
        );
        material.update();
        this.material = material;

        this.meshEntity.render.meshInstances[0].material = material;
        this.meshEntity.render.layers = [this.scene.worldLayer.id];

        this.scene.contentRoot.addChild(this.entity);
        this.updateWorldBound();
    }

    remove() {
        this.scene.contentRoot.removeChild(this.entity);
        this.scene.boundDirty = true;
    }

    destroy() {
        super.destroy();
        this.entity.destroy();
        this.material?.destroy();
        this.texture?.destroy();
    }

    // orient the plane's face to point at the given world-space position
    faceCamera(cameraPosition: Vec3) {
        this.entity.lookAt(cameraPosition);
        this.updateWorldBound();
    }

    move(position?: Vec3, rotation?: Quat, scale?: Vec3) {
        if (position) {
            this.entity.setLocalPosition(position);
        }
        if (rotation) {
            this.entity.setLocalRotation(rotation);
        }
        if (scale) {
            this.entity.setLocalScale(scale);
        }
        this.updateWorldBound();
    }

    private updateWorldBound() {
        this.worldBoundStorage.setFromTransformedAabb(this.localBoundStorage, this.entity.getWorldTransform());
        if (this.scene) {
            this.scene.boundDirty = true;
        }
    }

    get worldBound(): BoundingBox | null {
        return this.worldBoundStorage;
    }

    serialize(serializer: Serializer) {
        serializer.packa(this.entity.getWorldTransform().data);
        serializer.pack(this.visible);
    }

    set name(newName: string) {
        this._name = newName;
    }

    get name() {
        return this._name;
    }

    set visible(value: boolean) {
        this._visible = value;
        this.entity.enabled = value;
    }

    get visible() {
        return this._visible;
    }
}

export { ImageElement };
