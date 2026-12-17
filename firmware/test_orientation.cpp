#include "flight_controller/orientation.hpp"
#include <cassert>
#include <cmath>

// Reproduce a full physical turn at 360 degrees per second, well beyond
// the original gyro range. The rig uses -Z forward, +X up and +Y left.
int main(){
    for(bool roll : {false,true}) for(int sign : {-1,1}){
        Orientation o{SensorAxis::negative_z};
        for(int i=0;i<110;i++)o.update({1,0,0,0,0,0},.01f);
        assert(o.ready());
        const float rate=sign*360.f;
        for(int i=1;i<=100;i++){
            const auto a=i*sign*6.2831853f/100;
            const auto c=std::cos(a),s=std::sin(a);
            SensorSample sample{c,roll?s:0,roll?0:-s,0,roll?0:-rate,roll?-rate:0};
            o.update(sample,.01f);
            const auto v=o.attitude();
            assert(std::abs(v.z-c)<.01f);
            assert(std::abs((roll?v.y:v.x)-s)<.01f);
        }
    }
}
