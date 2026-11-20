'use-client'

type StaticCanvasProps = {
    
}

export default function StaticCanvas() {
    return(
        <canvas style={{width:500, height: 500, backgroundColor: "gray"}}
            onPointerDown={props.onPointerDown}
            onPointerMove={props.onPointerMove}
        />
    );
}