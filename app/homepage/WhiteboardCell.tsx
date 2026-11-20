'use-client'
import { useRouter } from "next/navigation";
export default function WhiteboardCell() {
    const router = useRouter();
    function goToBoard() {
        console.log("switch to board");
        router.push("./mainpage");
    }
    return(
        <div style={{height:"150px", width:"150px", border:" 1px solid black"}} onClick={goToBoard}>

        </div>
    );
}