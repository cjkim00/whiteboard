'use-client'
import { useRouter } from "next/navigation";
// Render a board tile that opens the drawing page.
export default function WhiteboardCell() {
    const router = useRouter();
    // Navigate to the drawing page.
    function goToBoard() {
        console.log("switch to board");
        router.push("./mainpage");
    }
    return(
        <div style={{height:"150px", width:"150px", border:" 1px solid black"}} onClick={goToBoard}>

        </div>
    );
}
